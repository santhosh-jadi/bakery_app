import Modal from './Modal.jsx';

export default function ConfirmationDialog({
  open,
  onClose,
  onConfirm,
  title = 'Are you sure?',
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  destructive = false,
}) {
  return (
    <Modal open={open} onClose={onClose} title={title} maxWidth="max-w-md">
      {description && <p className="text-sm text-bakery-charcoal/80">{description}</p>}
      <div className="mt-6 flex items-center justify-end gap-3">
        <button type="button" onClick={onClose} className="btn-secondary !py-2 !px-4">
          {cancelLabel}
        </button>
        <button
          type="button"
          onClick={() => {
            onConfirm?.();
            onClose?.();
          }}
          className={
            destructive
              ? 'inline-flex items-center justify-center rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700'
              : 'btn-accent !py-2 !px-4'
          }
        >
          {confirmLabel}
        </button>
      </div>
    </Modal>
  );
}
