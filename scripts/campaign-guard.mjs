/*
 * SPDX-FileCopyrightText: 2026 Amalgam Solucoes em TI Ltda.
 * SPDX-License-Identifier: MIT
 */

export function campaignHoldErrors(source) {
  const remainsDraft = /^draft: true$/m.test(source);
  const holdRemains = /PLUGIN_LAUNCH_HOLD|Campaign hold/i.test(source);
  return !remainsDraft && holdRemains
    ? ["7.3.0 article cannot become public while the plugin campaign hold remains"]
    : [];
}
