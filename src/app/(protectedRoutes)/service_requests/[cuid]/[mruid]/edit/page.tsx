"use client";

import { Loading } from "@components/Loading";
import { withClientAccess } from "@hooks/permissionHOCs";

import { useServiceRequestEditLogic } from "./hook";
import { NewServiceRequestView } from "../../new/view";

interface MREditPageProps {
  params: Promise<{ cuid: string; mruid: string }>;
}

function MREditPage({ params }: MREditPageProps) {
  const logic = useServiceRequestEditLogic({ params });

  if (logic.isLoading) {
    return <Loading description="Loading request…" />;
  }

  return (
    <NewServiceRequestView
      form={logic.form}
      isSubmitting={logic.isSubmitting}
      propertyOptions={[]}
      unitOptions={[]}
      showUnitField={false}
      isLoadingProperties={false}
      imageFiles={logic.imageFiles}
      videoFile={logic.videoFile}
      imageError={logic.imageError}
      videoError={logic.videoError}
      previewItems={logic.previewItems}
      locationComplete={logic.locationComplete}
      detailsComplete={logic.detailsComplete}
      schedulingComplete={logic.schedulingComplete}
      attachmentsComplete={logic.attachmentsComplete}
      toggleAvailability={logic.toggleAvailability}
      handleImagesChange={logic.handleImagesChange}
      handleVideoChange={logic.handleVideoChange}
      handleFormSubmit={logic.handleFormSubmit}
      setImageError={logic.setImageError}
      setVideoError={logic.setVideoError}
      handleBack={logic.handleBack}
      mode="edit"
      propertyAddress={logic.propertyAddress}
    />
  );
}

export default withClientAccess(MREditPage);
