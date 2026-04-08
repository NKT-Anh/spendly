import { ReportPeriod } from '../types';

export const REPORT_PERIOD_OPTIONS: { key: ReportPeriod; label: string }[] = [
  { key: 'day', label: 'Ngày' },
  { key: 'week', label: 'Tuần' },
  { key: 'month', label: 'Tháng' },
  { key: 'year', label: 'Năm' },
];

export const REPORT_PREVIOUS_PERIOD_LABEL: Record<ReportPeriod, string> = {
  day: 'hôm qua',
  week: 'tuần trước',
  month: 'tháng trước',
  year: 'năm trước',
};
