import React, { Suspense } from "react";
import { Loading } from "@components/Loading";

import LoginClient from "./LoginClient";

export default function Login() {
  return (
    <Suspense fallback={<Loading size="regular" />}>
      <LoginClient />
    </Suspense>
  );
}
