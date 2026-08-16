/**
 * Abstract Base Collector Interface.
 * @abstract
 */
export class BaseCollector {
  /**
   * Programmatically retrieves raw un-sanitized extraction payload arrays from a source target.
   * @param {string} url - Target public website directory URL path to crawl.
   * @returns {Promise<Array<Object>>} - Direct un-normalized data array output.
   */
  async collect(url) {
    throw new Error("Architecture Violation: Method 'collect(url)' must be implemented by subclass.");
  }
}
