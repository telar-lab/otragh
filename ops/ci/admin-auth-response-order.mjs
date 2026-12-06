export function getLateAdminSuccessResponses(responseEvents, cookieEvents = []) {
  const logoutIndex = responseEvents.findIndex(
    (event) => event.path === '/api/v1/auth/logout' && event.method === 'POST',
  );

  if (logoutIndex === -1) {
    return {
      logoutObserved: false,
      lateAdminSuccessResponses: [],
      lateAdminCookieResponses: [],
    };
  }

  const logoutEvent = responseEvents[logoutIndex];
  const isLateRelativeToLogout = (event, fallbackIndex) => {
    const hasTimestamps = Number.isFinite(logoutEvent.startedAt)
      && Number.isFinite(logoutEvent.receivedAt)
      && Number.isFinite(event.startedAt)
      && Number.isFinite(event.receivedAt);

    if (hasTimestamps) {
      // Only flag requests that began before the logout request and whose
      // responses arrived after the logout response was received.
      return event.startedAt <= logoutEvent.startedAt
        && event.receivedAt > logoutEvent.receivedAt;
    }

    return fallbackIndex > logoutIndex;
  };

  const lateAdminSuccessResponses = responseEvents.filter(
    (event, index) => event.path.startsWith('/api/v1/admin/')
      && event.status === 200
      && isLateRelativeToLogout(event, index),
  );

  const lateAdminCookieResponses = cookieEvents.filter(
    (event) => event.path.startsWith('/api/v1/admin/')
      && Number.isFinite(logoutEvent.startedAt)
      && Number.isFinite(logoutEvent.receivedAt)
      && Number.isFinite(event.startedAt)
      && Number.isFinite(event.receivedAt)
      && event.startedAt <= logoutEvent.startedAt
      && event.receivedAt > logoutEvent.receivedAt,
  );

  return {
    logoutObserved: true,
    lateAdminSuccessResponses,
    lateAdminCookieResponses,
  };
}
