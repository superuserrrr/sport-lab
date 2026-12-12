function requestResult(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function transactionDone(transaction) {
  return new Promise((resolve, reject) => {
    transaction.oncomplete = resolve;
    transaction.onabort = () => reject(transaction.error);
  });
}

export async function openOfflineDiary() {
  const request = indexedDB.open('sport-lab-offline', 1);
  request.onupgradeneeded = () => {
    request.result.createObjectStore('journal');
    request.result.createObjectStore('pending', { keyPath: 'id' });
  };
  const database = await requestResult(request);
  return {
    async read() {
      const tx = database.transaction(['journal', 'pending']);
      const [snapshot, pending] = await Promise.all([
        requestResult(tx.objectStore('journal').get('snapshot')),
        requestResult(tx.objectStore('pending').getAll()),
        transactionDone(tx),
      ]);
      pending.sort((a, b) => b.savedAt - a.savedAt);
      return { snapshot, pending: pending.map(entry => entry.session) };
    },
    async stage(session) {
      const tx = database.transaction('pending', 'readwrite');
      tx.objectStore('pending').put({ id: session.id, savedAt: Date.now(), session });
      await transactionDone(tx);
    },
    async remember(snapshot, receivedIds) {
      const tx = database.transaction(['journal', 'pending'], 'readwrite');
      const journal = tx.objectStore('journal');
      const previous = journal.get('snapshot');
      previous.onsuccess = () => {
        if (!previous.result || previous.result.revision <= snapshot.revision) journal.put(snapshot, 'snapshot');
      };
      const pending = tx.objectStore('pending');
      for (const id of receivedIds) pending.delete(id);
      await transactionDone(tx);
    },
  };
}
