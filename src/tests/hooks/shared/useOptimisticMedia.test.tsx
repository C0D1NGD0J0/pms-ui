import React from "react";
import { usePendingMediaStore } from "@store/pendingMedia.store";
import { renderHook, waitFor, act } from "@testing-library/react";
import { QueryClientProvider, QueryClient } from "@tanstack/react-query";
import { useOptimisticMedia, usePendingMedia } from "@hooks/useOptimisticMedia";

type CachedRecord = { name: string; images: { url: string }[] };
type SaveResult = { data: { images: { url: string }[] } };

const DETAIL_KEY = ["/getProperty", "cuid-1", "pid-1"];
const LIST_KEY = ["/getProperties", "cuid-1"];

let objectUrlCount = 0;

beforeAll(() => {
  global.URL.createObjectURL = jest.fn(
    () => `blob:preview-${++objectUrlCount}`
  );
  global.URL.revokeObjectURL = jest.fn();
});

beforeEach(() => {
  objectUrlCount = 0;
  jest.clearAllMocks();
  usePendingMediaStore.setState({ itemsByScope: {} });
});

const createClient = () =>
  new QueryClient({ defaultOptions: { queries: { retry: false } } });

const createWrapper = (queryClient: QueryClient) => {
  const Wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  Wrapper.displayName = "QueryWrapper";
  return Wrapper;
};

const mergeSaved = (cached: CachedRecord, result: SaveResult) => ({
  ...cached,
  images: result.data.images,
});

const renderMediaHook = (queryClient = createClient()) =>
  renderHook(
    () =>
      useOptimisticMedia<SaveResult, CachedRecord>({
        queryKey: DETAIL_KEY,
        mergeSaved,
        invalidateKeys: [LIST_KEY],
      }),
    { wrapper: createWrapper(queryClient) }
  );

const photo = (name = "front.png") =>
  new File(["x"], name, { type: "image/png" });

const deferred = <T,>() => {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
};

describe("useOptimisticMedia", () => {
  it("shows picked files as uploading from a local object URL", async () => {
    const { result } = renderMediaHook();
    const save = deferred<SaveResult>();

    act(() => {
      void result.current.upload(
        [{ file: photo(), group: "images" }],
        () => save.promise
      );
    });

    expect(result.current.pendingMedia).toEqual([
      expect.objectContaining({
        url: "blob:preview-1",
        filename: "front.png",
        type: "image",
        status: "uploading",
        group: "images",
      }),
    ]);
    expect(result.current.isUploading).toBe(true);

    await act(async () => {
      save.resolve({ data: { images: [] } });
      await save.promise;
    });
  });

  it("swaps previews for the saved media, seeds the cache and refetches every query", async () => {
    const queryClient = createClient();
    queryClient.setQueryData<CachedRecord>(DETAIL_KEY, {
      name: "Old",
      images: [],
    });
    queryClient.setQueryData<CachedRecord>([...DETAIL_KEY, "leases"], {
      name: "Old",
      images: [],
    });
    const invalidateSpy = jest.spyOn(queryClient, "invalidateQueries");
    const { result } = renderMediaHook(queryClient);
    const saved = { data: { images: [{ url: "https://s3/front.png" }] } };

    await act(async () => {
      await result.current.upload([photo()], () => Promise.resolve(saved));
    });

    expect(result.current.pendingMedia).toHaveLength(0);
    expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:preview-1");
    expect(queryClient.getQueryData<CachedRecord>(DETAIL_KEY)?.images).toEqual(
      saved.data.images
    );
    expect(
      queryClient.getQueryData<CachedRecord>([...DETAIL_KEY, "leases"])?.images
    ).toEqual(saved.data.images);
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: DETAIL_KEY,
      refetchType: "all",
    });
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: LIST_KEY,
      refetchType: "all",
    });
  });

  it("marks files failed on error, then retries the same save", async () => {
    const { result } = renderMediaHook();
    const task = jest
      .fn<Promise<SaveResult>, []>()
      .mockRejectedValueOnce(new Error("Network down"))
      .mockResolvedValueOnce({ data: { images: [] } });

    await act(async () => {
      await expect(result.current.upload([photo()], task)).rejects.toThrow(
        "Network down"
      );
    });

    expect(result.current.pendingMedia[0].status).toBe("failed");
    expect(result.current.hasFailed).toBe(true);
    expect(URL.revokeObjectURL).not.toHaveBeenCalled();

    await act(async () => {
      await result.current.retry();
    });

    expect(task).toHaveBeenCalledTimes(2);
    expect(result.current.pendingMedia).toHaveLength(0);
    expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:preview-1");
  });

  it("drops stale failed previews when the form is submitted again", async () => {
    const { result } = renderMediaHook();
    const file = photo();

    await act(async () => {
      await result.current
        .upload([file], () => Promise.reject(new Error("fail")))
        .catch(() => undefined);
    });
    expect(result.current.pendingMedia).toHaveLength(1);

    const save = deferred<SaveResult>();
    act(() => {
      void result.current.upload([file], () => save.promise);
    });

    expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:preview-1");
    expect(result.current.pendingMedia).toHaveLength(1);
    expect(result.current.pendingMedia[0]).toEqual(
      expect.objectContaining({ url: "blob:preview-2", status: "uploading" })
    );

    await act(async () => {
      save.resolve({ data: { images: [] } });
      await save.promise;
    });
  });

  it("removes a failed file and revokes its URL", async () => {
    const { result } = renderMediaHook();

    await act(async () => {
      await result.current
        .upload([photo()], () => Promise.reject(new Error("fail")))
        .catch(() => undefined);
    });
    const [failed] = result.current.pendingMedia;

    act(() => result.current.remove(failed.id));

    expect(result.current.pendingMedia).toHaveLength(0);
    expect(URL.revokeObjectURL).toHaveBeenCalledWith(failed.url);
    await act(async () => {
      expect(await result.current.retry()).toBeUndefined();
    });
  });

  it("never revokes a preview URL the caller owns", async () => {
    const { result } = renderMediaHook();

    await act(async () => {
      await result.current.upload(
        [{ file: photo(), previewUrl: "blob:room-preview" }],
        () => Promise.resolve({ data: { images: [] } })
      );
    });

    expect(URL.createObjectURL).not.toHaveBeenCalled();
    expect(URL.revokeObjectURL).not.toHaveBeenCalled();
  });

  it("revokes settled previews on unmount", async () => {
    const { result, unmount } = renderMediaHook();

    await act(async () => {
      await result.current
        .upload([photo()], () => Promise.reject(new Error("fail")))
        .catch(() => undefined);
    });

    unmount();

    expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:preview-1");
    expect(usePendingMediaStore.getState().itemsByScope).toEqual({});
  });

  it("keeps in-flight previews visible to other pages until the save settles", async () => {
    const queryClient = createClient();
    const { result, unmount } = renderMediaHook(queryClient);
    const reader = renderHook(() => usePendingMedia(DETAIL_KEY, "images"), {
      wrapper: createWrapper(queryClient),
    });
    const save = deferred<SaveResult>();
    let upload!: Promise<SaveResult>;

    act(() => {
      upload = result.current.upload(
        [{ file: photo(), group: "images" }],
        () => save.promise
      );
    });
    unmount();

    expect(reader.result.current).toHaveLength(1);
    expect(URL.revokeObjectURL).not.toHaveBeenCalled();

    await act(async () => {
      save.resolve({ data: { images: [] } });
      await upload;
    });

    await waitFor(() => expect(reader.result.current).toHaveLength(0));
    expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:preview-1");
  });

  it("filters pending media by group for readers", () => {
    const queryClient = createClient();
    const { result } = renderMediaHook(queryClient);
    const save = deferred<SaveResult>();

    act(() => {
      void result.current.upload(
        [
          { file: photo(), group: "images" },
          {
            file: new File(["d"], "deed.pdf", { type: "application/pdf" }),
            group: "documents",
          },
        ],
        () => save.promise
      );
    });

    const { result: images } = renderHook(
      () => usePendingMedia(DETAIL_KEY, "images"),
      { wrapper: createWrapper(queryClient) }
    );
    expect(images.current).toHaveLength(1);
    expect(images.current[0].filename).toBe("front.png");
    expect(result.current.pendingMedia[1].type).toBe("document");
  });
});
