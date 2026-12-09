const el = id => document.getElementById(id);
async function refresh() {
  el('refresh').disabled = true;
  el('notice').textContent = 'Checking the API and database?';
  const [health, stats] = await Promise.allSettled(['/health', '/api/v1/users/stats'].map(async path => {
    const response = await fetch(path, { cache: 'no-store', signal: AbortSignal.timeout(8000) });
    return response.json();
  }));
  const state = health.value;
  const data = stats.value?.data;
  el('status').textContent = state?.status || 'Unavailable';
  el('database').textContent = state?.database || 'Unknown';
  el('total').textContent = data?.total ?? '?';
  el('average').textContent = data?.averageAge == null ? '?' : Number(data.averageAge.toFixed(1));
  el('notice').textContent = state?.success && data ? 'Updated ' + new Date().toLocaleTimeString() : 'Some metrics are unavailable. Check the database connection and refresh.';
  el('refresh').disabled = false;
}
el('refresh').addEventListener('click', refresh);
refresh();
