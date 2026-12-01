import { useEffect, useId, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import type { AgentReport, FindingStatus } from '../../../types/api-run';
import type { FindingFilter } from '../../../types/report-evidence';
import type { EvidenceChartPreview } from '../../../types/evidence-chart';
import { ReportHelpers } from '../../../helpers/report-helpers';
import { EvidenceHelpers } from '../../../helpers/evidence-helpers';
import { EvidenceTooltip } from '../EvidenceTooltip/EvidenceTooltip';
import { AnimatedCount } from '../AnimatedCount/AnimatedCount';
import { ChartRoot } from './EvidenceChart.styles';
export function EvidenceChart({
  report,
  filter,
  onFilter,
}: {
  report: AgentReport;
  filter: FindingFilter;
  onFilter: (filter: FindingFilter) => void;
}) {
  const reduced = useReducedMotion();
  const tooltipId = useId();
  const [preview, setPreview] = useState<EvidenceChartPreview | null>(null);
  const counts = ReportHelpers.countFindings(report.results.flatMap((result) => result.findings));
  const rows = EvidenceHelpers.trialEvidenceRows(report);
  const maximum = EvidenceHelpers.evidenceAxisMaximum(rows);
  useEffect(() => {
    const dismiss = () => setPreview(null);
    window.addEventListener('scroll', dismiss, true);
    window.addEventListener('resize', dismiss);
    return () => {
      window.removeEventListener('scroll', dismiss, true);
      window.removeEventListener('resize', dismiss);
    };
  }, []);
  function toggle(status: FindingStatus) {
    onFilter(filter === status ? 'all' : status);
  }
  function inspect(
    target: Element,
    status: FindingStatus,
    count: number,
    total: number,
    trial?: string,
  ) {
    const { left, right, top, bottom } = target.getBoundingClientRect();
    setPreview({
      status,
      count,
      total,
      trial,
      targetId: target.id,
      anchor: { left, right, top, bottom },
    });
  }
  return (
    <ChartRoot aria-label="Evidence coverage">
      <div className="chart-title">
        <h3>Evidence overview</h3>
        <p className="overview-total">
          <AnimatedCount value={counts.total} /> criteria · {rows.length}{' '}
          {rows.length === 1 ? 'trial' : 'trials'}
        </p>
      </div>
      <div className="summary-stats" role="group" aria-label="Finding status totals">
        {EvidenceHelpers.evidenceSegments.map((segment) => (
          <button
            key={segment.status}
            className="summary-stat"
            onClick={() => toggle(segment.status)}
            onMouseEnter={(event) =>
              inspect(event.currentTarget, segment.status, counts[segment.status], counts.total)
            }
            onMouseLeave={() => setPreview(null)}
            onFocus={(event) =>
              inspect(event.currentTarget, segment.status, counts[segment.status], counts.total)
            }
            onBlur={() => setPreview(null)}
            id={`${tooltipId}-summary-${segment.status}`}
            aria-describedby={
              preview?.targetId === `${tooltipId}-summary-${segment.status}` ? tooltipId : undefined
            }
            onKeyDown={(event) => {
              if (event.key === 'Escape') setPreview(null);
            }}
            aria-label={`Filter ${segment.label.toLowerCase()} findings`}
            aria-pressed={filter === segment.status}
          >
            <span className="summary-label">
              <i style={{ background: segment.color }} />
              {segment.label}
            </span>
            <span className="summary-value">
              <AnimatedCount value={counts[segment.status]} />
              <small>
                {EvidenceHelpers.evidencePercentage(counts[segment.status], counts.total)}%
              </small>
            </span>
          </button>
        ))}
      </div>
      {!counts.total && <p className="empty-distribution">No criteria returned</p>}
      {preview && <EvidenceTooltip id={tooltipId} preview={preview} />}
      {rows.length > 0 && (
        <div className="trial-comparison" aria-label="Evidence by trial">
          <div className="comparison-heading">
            <h4>Trial comparison</h4>
            <span>Criteria count</span>
          </div>
          <div className="comparison-axis" aria-hidden="true">
            <span />
            <div className="axis-scale">
              {Array.from({ length: 6 }, (_, index) => (
                <span key={index}>{(maximum / 5) * index}</span>
              ))}
            </div>
            <span />
          </div>
          {rows.map((row, rowIndex) => (
            <div className="comparison-row" key={row.id}>
              <div className="trial-label">
                <small>{row.sourceLabel}</small>
                <span title={row.title}>{row.title}</span>
              </div>
              <svg
                viewBox="0 0 500 42"
                role="group"
                aria-label={`${row.counts.met} supported, ${row.counts.unknown} need information, ${row.counts.not_met} conflicts`}
                preserveAspectRatio="none"
              >
                {[0, 100, 200, 300, 400, 500].map((x) => (
                  <line className="grid-line" x1={x} x2={x} y1="0" y2="42" key={x} />
                ))}
                {EvidenceHelpers.evidenceSegments.map((segment, index) => {
                  const count = row.counts[segment.status];
                  if (!count) return null;
                  const previous = EvidenceHelpers.evidenceSegments
                    .slice(0, index)
                    .reduce((sum, item) => sum + row.counts[item.status], 0);
                  const x = (previous / maximum) * 500;
                  const width = (count / maximum) * 500;
                  return (
                    <g key={segment.status}>
                      <motion.rect
                        x={x}
                        width={width}
                        y="11"
                        height="20"
                        rx="1"
                        fill={segment.color}
                        initial={reduced ? false : { width: 0 }}
                        whileInView={{ width }}
                        viewport={{ once: true }}
                        transition={{
                          duration: 0.85,
                          delay: rowIndex * 0.09 + index * 0.07,
                          ease: [0.22, 1, 0.36, 1],
                        }}
                        role="button"
                        tabIndex={0}
                        id={`${tooltipId}-${row.id}-${segment.status}`}
                        aria-describedby={
                          preview?.targetId === `${tooltipId}-${row.id}-${segment.status}`
                            ? tooltipId
                            : undefined
                        }
                        aria-label={`${row.title}: ${count} ${segment.label.toLowerCase()} findings`}
                        aria-pressed={filter === segment.status}
                        onClick={() => toggle(segment.status)}
                        onKeyDown={(event) => {
                          if (event.key === 'Escape') setPreview(null);
                          if (event.key === 'Enter' || event.key === ' ') {
                            event.preventDefault();
                            toggle(segment.status);
                          }
                        }}
                        onMouseEnter={(event) =>
                          inspect(
                            event.currentTarget,
                            segment.status,
                            count,
                            row.counts.total,
                            row.title,
                          )
                        }
                        onMouseLeave={() => setPreview(null)}
                        onFocus={(event) =>
                          inspect(
                            event.currentTarget,
                            segment.status,
                            count,
                            row.counts.total,
                            row.title,
                          )
                        }
                        onBlur={() => setPreview(null)}
                      />
                      {width > 28 && (
                        <text
                          className="bar-count"
                          x={x + width / 2}
                          y="25"
                          textAnchor="middle"
                          aria-hidden="true"
                        >
                          {count}
                        </text>
                      )}
                    </g>
                  );
                })}
              </svg>
              <span className="trial-total" aria-label={`${row.counts.total} criteria`}>
                {row.counts.total}
              </span>
            </div>
          ))}
        </div>
      )}
      <p className="chart-note">
        Select a status or bar to filter findings. Counts describe the evidence, not eligibility.
      </p>
    </ChartRoot>
  );
}
