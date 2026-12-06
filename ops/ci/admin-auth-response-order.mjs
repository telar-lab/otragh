export function getLateAdminSuccessResponses(responseEvents) {
  const logoutIndex = responseEvents.findIndex(
    (event) => event.path === '/api/v1/auth/logout' && event.method === 'POST',
  );

  if (logoutIndex === -1) {
    return { logoutObserved: false, lateAdminSuccessResponses: [] };
  }

  return {
    logoutObserved: true,
    lateAdminSuccessResponses: responseEvents.slice(logoutIndex + 1).filter(
      (event) => event.path.startsWith('/api/v1/admin/') && event.status === 200,
    ),
  };
}
