const offlineButton = document.getElementById('save-offline');
if ('serviceWorker' in navigator && window.isSecureContext) {
  offlineButton.hidden = false;
  const ready = () => {
    offlineButton.textContent = '离线已就绪';
    offlineButton.disabled = true;
  };
  if (navigator.serviceWorker.controller) ready();
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (navigator.serviceWorker.controller) ready();
  });

  offlineButton.addEventListener('click', async () => {
    offlineButton.disabled = true;
    offlineButton.textContent = '正在保存…';
    const fail = () => {
      offlineButton.textContent = '保存失败，点此重试';
      offlineButton.disabled = false;
    };
    try {
      const registration = await navigator.serviceWorker.register('./offline-worker.js');
      const watch = worker => {
        if (!worker) return;
        worker.addEventListener('statechange', () => {
          if (worker.state === 'redundant' && !navigator.serviceWorker.controller) fail();
        });
      };
      watch(registration.installing);
      registration.addEventListener('updatefound', () => watch(registration.installing));
      if (registration.active) ready();
    } catch {
      fail();
    }
  });
}
