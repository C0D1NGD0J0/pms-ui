// Stub — wired up later
// Will use Mantine useForm + zodResolver with the maintenance validation schema.

export function useMaintenanceForm() {
  const handleSubmit = () => {
    // TODO: POST /api/v1/maintenance/:cuid
  };

  return {
    form: null,
    handleSubmit,
    isSubmitting: false,
  };
}
