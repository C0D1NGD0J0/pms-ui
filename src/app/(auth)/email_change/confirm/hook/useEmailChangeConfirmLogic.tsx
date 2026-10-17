import { useState } from "react";
import { authService } from "@services/auth";
import { useSearchParams } from "next/navigation";
import { getApiErrorMessage } from "@utils/helpers";
import { useMutation } from "@tanstack/react-query";

/** Confirmation is an explicit click (not on page load) so link scanners can't redeem the token. */
export function useEmailChangeConfirmLogic() {
  const searchParams = useSearchParams();
  const token = searchParams.get("t");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const confirmMutation = useMutation({
    mutationFn: (confirmToken: string) =>
      authService.confirmEmailChange(confirmToken),
    onError: (error) => {
      setErrorMessage(getApiErrorMessage(error, ""));
    },
  });

  const handleConfirm = () => {
    if (!token) return;
    setErrorMessage(null);
    confirmMutation.mutate(token);
  };

  return {
    token,
    handleConfirm,
    isPending: confirmMutation.isPending,
    isSuccess: confirmMutation.isSuccess,
    isError: confirmMutation.isError,
    errorMessage,
  };
}
