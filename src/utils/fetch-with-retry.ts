const ATTEMPTS = 4;
const BASE_DELAY_IN_MILLISECONDS = 2000;

// The build reads several remote services, and any of them can answer one
// request with a passing error. Retry a network failure, a 408, a 429 and a
// 5xx; every other answer, such as a 404, is final and returned at once. When
// the attempts run out, the last answer is returned, or the last network error
// thrown, so an outage still reaches the caller.
export async function fetchWithRetry(
  url: string,
  init?: RequestInit
): Promise<Response> {
  for (let attempt = 1; ; attempt++) {
    const isLastAttempt = attempt === ATTEMPTS;
    let reason: string;
    try {
      const response = await fetch(url, init);
      if (isLastAttempt || !isTransientStatus(response.status)) {
        return response;
      }
      reason = `answered ${response.status}`;
      await response.body?.cancel();
    } catch (error) {
      if (isLastAttempt) {
        throw error;
      }
      reason = String(error);
    }
    const delay = BASE_DELAY_IN_MILLISECONDS * 2 ** (attempt - 1);
    process.emitWarning(
      `${url} ${reason}; attempt ${attempt} of ${ATTEMPTS}, next in ${delay} ms`
    );
    await new Promise(resolve => setTimeout(resolve, delay));
  }
}

function isTransientStatus(status: number): boolean {
  return status === 408 || status === 429 || status >= 500;
}
