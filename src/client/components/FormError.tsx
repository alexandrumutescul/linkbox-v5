interface FormErrorProps {
  id?: string;
  message?: string | null;
}

export function FormError({ id, message }: FormErrorProps) {
  if (!message) {
    return null;
  }

  return (
    <p id={id} className="error-message" role="alert">
      {message}
    </p>
  );
}
