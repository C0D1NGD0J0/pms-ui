"use client";

import { useQuery } from "@tanstack/react-query";
import { userService } from "@services/users";
import { useAuth } from "@src/store";
import {
  IProfileCompletion,
  ICompletionSection,
} from "@interfaces/user.interface";
import { PROFILE_COMPLETION_KEYS } from "@utils/constants";

export type { IProfileCompletion, ICompletionSection };

const FIVE_MINUTES = 5 * 60 * 1000;

export const useProfileCompletion = () => {
  const { client } = useAuth();
  const cuid = client?.cuid ?? "";

  return useQuery<IProfileCompletion>({
    queryKey: PROFILE_COMPLETION_KEYS.completion(cuid),
    queryFn: async () => {
      const response = await userService.getProfileCompletion(cuid);
      return (response ?? null) as IProfileCompletion;
    },
    enabled: !!cuid,
    staleTime: FIVE_MINUTES,
  });
};
