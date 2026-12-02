      (() => {
        const loading = document.getElementById('app-loading');
        const recovery = document.getElementById('boot-recovery');
        const status = document.getElementById('boot-status');
        function failed() {
          if (!loading.isConnected) return;
          status.textContent = 'HaibuOS no pudo iniciar';
          recovery.hidden = false;
        }
        window.addEventListener('error', failed, true);
        window.addEventListener('unhandledrejection', failed);
        setTimeout(failed, 20000);
        document.getElementById('boot-retry').addEventListener('click', async (event) => {
          event.currentTarget.disabled = true;
          try {
            if ('serviceWorker' in navigator) {
              const registration = await navigator.serviceWorker.getRegistration();
              if (registration) await Promise.race([registration.update().catch(() => {}), new Promise(resolve => setTimeout(resolve, 2500))]);
            }
          } finally {
            location.reload();
          }
        });
      })();
