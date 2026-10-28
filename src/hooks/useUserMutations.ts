import type { QueryKey } from "@tanstack/react-query";
import { useNotification } from "@hooks/useNotification";
import { useQueryClient, useMutation } from "@tanstack/react-query";

export interface UserMutationsConfig<
  TUpdateData = unknown,
  TRemoveResponse = unknown,
> {
  entityLabel: string;
  // Optional so a hook only wires the operation it exposes (each may need a different id)
  updateFn?: (data: TUpdateData) => Promise<unknown>;
  removeFn?: () => Promise<TRemoveResponse>;
  /** Takes the user to reconnect when known at click time (see mutate(targetUid)) */
  reconnectFn?: (targetUid?: string) => Promise<unknown>;
  invalidateOnUpdate: QueryKey[];
  invalidateOnRemove: QueryKey[];
  invalidateOnReconnect?: QueryKey[];
  onUpdateSuccess?: () => void;
  onRemoveSuccess?: (response: TRemoveResponse) => void;
  onReconnectSuccess?: () => void;
  silenceRemoveError?: boolean;
}

export function useUserMutations<
  TUpdateData = unknown,
  TRemoveResponse = unknown,
>(config: UserMutationsConfig<TUpdateData, TRemoveResponse>) {
  const queryClient = useQueryClient();
  const { message } = useNotification();

  const {
    entityLabel,
    updateFn,
    removeFn,
    reconnectFn,
    invalidateOnUpdate,
    invalidateOnRemove,
    invalidateOnReconnect,
    onUpdateSuccess,
    onRemoveSuccess,
    onReconnectSuccess,
    silenceRemoveError = false,
  } = config;

  const updateUser = useMutation({
    mutationFn: (data: TUpdateData) =>
      updateFn
        ? updateFn(data)
        : Promise.reject(
            new Error(`Updating ${entityLabel} is not supported here`)
          ),
    onSuccess: () => {
      message.success(`${entityLabel} updated successfully!`);
      invalidateOnUpdate.forEach((queryKey) => {
        queryClient.invalidateQueries({ queryKey: queryKey as QueryKey });
      });
      onUpdateSuccess?.();
    },
    onError: (error: any) => {
      message.error(
        error?.response?.data?.message ||
          error?.message ||
          `Failed to update ${entityLabel}. Please try again.`
      );
    },
  });

  const removeUser = useMutation({
    mutationFn: () =>
      removeFn
        ? removeFn()
        : Promise.reject(
            new Error(`Removing ${entityLabel} is not supported here`)
          ),
    onSuccess: (response) => {
      message.success(`${entityLabel} removed successfully!`);
      invalidateOnRemove.forEach((queryKey) => {
        queryClient.invalidateQueries({ queryKey: queryKey as QueryKey });
      });
      onRemoveSuccess?.(response);
    },
    onError: (error: any) => {
      if (silenceRemoveError) {
        console.error(`Failed to remove ${entityLabel.toLowerCase()}:`, error);
        return;
      }
      const errorMessage = error?.response?.data?.message || error?.message;
      if (errorMessage?.includes("Cannot archive yourself")) {
        message.error("You cannot remove yourself");
      } else {
        message.error(errorMessage || `Failed to remove ${entityLabel}`);
      }
    },
  });

  // Always call useMutation unconditionally to satisfy the Rules of Hooks.
  // When no reconnectFn is provided the mutationFn resolves immediately and
  // the mutation result is excluded from the returned object.
  const reconnectMutation = useMutation({
    // Pass the uid to mutate() when the row is picked in the same click — a uid captured at
    // render time is still the previous selection then
    mutationFn: (targetUid: string | void) =>
      reconnectFn
        ? reconnectFn(targetUid || undefined)
        : Promise.resolve(undefined),
    onSuccess: () => {
      if (!reconnectFn) return;
      message.success(`${entityLabel} reconnected successfully!`);
      (invalidateOnReconnect ?? []).forEach((queryKey) => {
        queryClient.invalidateQueries({ queryKey: queryKey as QueryKey });
      });
      onReconnectSuccess?.();
    },
    onError: (error: any) => {
      if (!reconnectFn) return;
      message.error(
        error?.response?.data?.message ||
          error?.message ||
          `Failed to reconnect ${entityLabel}. Please try again.`
      );
    },
  });

  const hasReconnect = !!reconnectFn;

  return {
    updateUser,
    isUpdating: updateUser.isPending,
    removeUser,
    isRemoving: removeUser.isPending,
    ...(hasReconnect && {
      reconnectUser: reconnectMutation,
      isReconnecting: reconnectMutation.isPending,
    }),
  };
}
