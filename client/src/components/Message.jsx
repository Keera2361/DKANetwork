import Alert from 'react-bootstrap/Alert';


export default function Message({ variant = 'danger', children, onClose }) {
  return (
    <Alert
      variant={variant}
      dismissible={Boolean(onClose)}
      onClose={onClose}
      className="mb-3"
      role="alert"
    >
      {children}
    </Alert>
  );
}
