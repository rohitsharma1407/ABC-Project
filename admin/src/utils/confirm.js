function createDialogMarkup({ title, message, confirmText, cancelText, danger }) {
  const overlay = document.createElement("div");
  overlay.className = "admin-confirm-overlay";

  const dialog = document.createElement("div");
  dialog.className = "admin-confirm-dialog";
  dialog.setAttribute("role", "dialog");
  dialog.setAttribute("aria-modal", "true");

  const uniqueId = `admin-confirm-${Date.now()}-${Math.floor(Math.random() * 10000)}`;

  const heading = document.createElement("h3");
  heading.className = "admin-confirm-title";
  heading.id = `${uniqueId}-title`;
  heading.textContent = title;

  const body = document.createElement("p");
  body.className = "admin-confirm-message";
  body.id = `${uniqueId}-message`;
  body.textContent = String(message || "Are you sure?");

  dialog.setAttribute("aria-labelledby", heading.id);
  dialog.setAttribute("aria-describedby", body.id);

  const actions = document.createElement("div");
  actions.className = "admin-confirm-actions";

  const cancelButton = document.createElement("button");
  cancelButton.type = "button";
  cancelButton.className = "admin-confirm-btn admin-confirm-cancel";
  cancelButton.textContent = cancelText;

  const confirmButton = document.createElement("button");
  confirmButton.type = "button";
  confirmButton.className = `admin-confirm-btn ${danger ? "admin-confirm-danger" : "admin-confirm-primary"}`;
  confirmButton.textContent = confirmText;

  actions.appendChild(cancelButton);
  actions.appendChild(confirmButton);
  dialog.appendChild(heading);
  dialog.appendChild(body);
  dialog.appendChild(actions);
  overlay.appendChild(dialog);

  return { overlay, dialog, cancelButton, confirmButton };
}

export function showConfirmDialog(message, options = {}) {
  if (typeof document === "undefined") {
    return Promise.resolve(false);
  }

  const {
    title = "Confirm Action",
    confirmText = "Confirm",
    cancelText = "Cancel",
    danger = true,
  } = options;

  return new Promise((resolve) => {
    const previousOverflow = document.body.style.overflow;
    const previouslyFocusedElement = document.activeElement;

    const { overlay, dialog, cancelButton, confirmButton } = createDialogMarkup({
      title,
      message,
      confirmText,
      cancelText,
      danger,
    });

    const cleanup = () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
      if (overlay.parentElement) {
        overlay.parentElement.removeChild(overlay);
      }

      if (previouslyFocusedElement && typeof previouslyFocusedElement.focus === "function") {
        previouslyFocusedElement.focus();
      }
    };

    const onCancel = () => {
      cleanup();
      resolve(false);
    };

    const onConfirm = () => {
      cleanup();
      resolve(true);
    };

    const onKeyDown = (event) => {
      if (event.key === "Escape") {
        onCancel();
        return;
      }

      if (event.key !== "Tab") {
        return;
      }

      const focusableElements = Array.from(
        dialog.querySelectorAll("button, [href], input, select, textarea, [tabindex]:not([tabindex='-1'])"),
      ).filter((element) => !element.hasAttribute("disabled") && element.getAttribute("aria-hidden") !== "true");

      if (focusableElements.length === 0) {
        event.preventDefault();
        return;
      }

      const firstElement = focusableElements[0];
      const lastElement = focusableElements[focusableElements.length - 1];
      const activeElement = document.activeElement;

      if (event.shiftKey && activeElement === firstElement) {
        event.preventDefault();
        lastElement.focus();
      } else if (!event.shiftKey && activeElement === lastElement) {
        event.preventDefault();
        firstElement.focus();
      }
    };

    overlay.addEventListener("click", (event) => {
      if (event.target === overlay) {
        onCancel();
      }
    });

    cancelButton.addEventListener("click", onCancel);
    confirmButton.addEventListener("click", onConfirm);

    document.body.style.overflow = "hidden";
    document.body.appendChild(overlay);
    document.addEventListener("keydown", onKeyDown);
    confirmButton.focus();
  });
}
