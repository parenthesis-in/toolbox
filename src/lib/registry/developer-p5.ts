import type { ToolEntry } from '../types';
import { tool as cron_expression_generator } from './developer-p5/cron-expression-generator';
import { tool as json_to_yaml } from './developer-p5/json-to-yaml';
import { tool as json_schema_generator } from './developer-p5/json-schema-generator';
import { tool as json_diff } from './developer-p5/json-diff';
import { tool as jsonpath_tester } from './developer-p5/jsonpath-tester';
import { tool as number_base_converter } from './developer-p5/number-base-converter';
import { tool as http_status_codes } from './developer-p5/http-status-codes';
import { tool as color_contrast_checker } from './developer-p5/color-contrast-checker';

/**
 * Phase 5 — developer tools expansion (8 tools), researched from common online
 * developer utilities that the Phase 1–3 inventory did not cover:
 *   - cron-expression-generator
 *   - json-to-yaml
 *   - json-schema-generator
 *   - json-diff
 *   - jsonpath-tester
 *   - number-base-converter
 *   - http-status-codes
 *   - color-contrast-checker
 */
export const developerP5Tools: ToolEntry[] = [
  cron_expression_generator,
  json_to_yaml,
  json_schema_generator,
  json_diff,
  jsonpath_tester,
  number_base_converter,
  http_status_codes,
  color_contrast_checker,
];
