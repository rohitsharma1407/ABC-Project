let toastRoot = null;

function getToastRoot() {
  if (typeof document === "undefined") {
    return null;
  }

  if (toastRoot && document.body.contains(toastRoot)) {
    return toastRoot;
  }

  toastRoot = document.getElementById("admin-toast-root");
  if (!toastRoot) {
    toastRoot = document.createElement("div");
    toastRoot.id = "admin-toast-root";
    toastRoot.className = "admin-toast-root";
    document.body.appendChild(toastRoot);
  }

  return toastRoot;
}

export function showToast(message, type = "info", timeout = 3200) {
  const root = getToastRoot();
  if (!root) {
    return;
  }

  const text = String(message || "Done").trim();
  if (!text) {
    return;
  }

  const toast = document.createElement("div");
  toast.className = `admin-toast admin-toast-${type}`;
  toast.setAttribute("role", "status");
  toast.textContent = text;

  root.appendChild(toast);

  requestAnimationFrame(() => {
    toast.classList.add("show");
  });

  const hide = () => {
    toast.classList.remove("show");
    setTimeout(() => {
      if (toast.parentElement) {
        toast.parentElement.removeChild(toast);
      }
    }, 180);
  };

  const timerId = window.setTimeout(hide, Math.max(1500, timeout));

  toast.addEventListener("click", () => {
    window.clearTimeout(timerId);
    hide();
  });
}

export function showSuccessToast(message) {
  showToast(message, "success");
}

export function showErrorToast(message) {
  showToast(message, "error", 3800);
}
