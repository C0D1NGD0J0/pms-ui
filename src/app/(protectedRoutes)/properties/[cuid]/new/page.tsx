"use client";
import { CreatePropertyView } from "./view";
import { usePropertyCreateLogic } from "./hook";

export default function CreateProperty() {
  const logic = usePropertyCreateLogic();
  return <CreatePropertyView {...logic} />;
}
