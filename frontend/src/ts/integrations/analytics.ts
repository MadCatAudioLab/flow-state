// Flow State: no analytics (Firebase/Google Analytics were removed). The
// functions stay so the code that calls them doesn't change.

export async function logAnalyticsEvent(
  _eventName: string,
  _params?: Record<string, string>,
): Promise<void> {
  // nothing is collected
}

export async function activateAnalytics(): Promise<void> {
  // nothing is collected
}
