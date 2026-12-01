import { SelectField } from '../../../components/SelectField/SelectField';
import { Download, Search, History, RefreshCw, ArrowUpRight, X } from 'lucide-react';
import type { RunHistoryProps } from '../../../types/workspace';
import { useRunHistory } from '../../../hooks/workspace-hooks';
import { AgentHelpers } from '../../../helpers/agent-helpers';
import {
  Panel,
  Field,
  Row,
  PrimaryButton,
  SecondaryButton,
  QuietButton,
  Tag,
  ErrorMessage,
  EmptyState,
} from '../WorkspaceUI/WorkspaceUI.styles';
import { HistoryRoot } from './RunHistory.styles';
export function RunHistory({ client, runs, onOpen, onRefresh, locked }: RunHistoryProps) {
  const history = useRunHistory(client, runs);
  const busy = Boolean(history.progress);
  return (
    <HistoryRoot>
      <Panel>
        <div className="history-heading">
          <div>
            <h2>Your screening runs</h2>
            <p>Find a previous review or export completed reports together.</p>
          </div>
          <SecondaryButton onClick={onRefresh}>
            <RefreshCw size={14} />
            Refresh runs
          </SecondaryButton>
        </div>
        <div className="history-stats">
          <div>
            <strong>{runs.length}</strong>
            <span>Recent runs</span>
          </div>
          <div>
            <strong>{runs.filter((run) => run.stage === 'completed').length}</strong>
            <span>Ready to export</span>
          </div>
          <div>
            <strong>{runs.filter((run) => !AgentHelpers.isTerminalRun(run.stage)).length}</strong>
            <span>In progress</span>
          </div>
        </div>
        <div className="history-filters">
          <Field>
            <span>
              <Search size={13} /> Search runs
            </span>
            <input
              value={history.query}
              onChange={(event) => history.setQuery(event.target.value)}
              placeholder="Run ID, status, or date"
            />
          </Field>
          <SelectField
            label="Status"
            value={history.filter}
            onChange={history.setFilter}
            options={[
              { value: 'all', label: 'All runs' },
              { value: 'completed', label: 'Ready for review' },
              { value: 'active', label: 'In progress' },
              { value: 'failed', label: 'Failed' },
              { value: 'cancelled', label: 'Cancelled' },
            ]}
          />
        </div>
        <div className="history-selection">
          <Row>
            <SecondaryButton
              disabled={busy || !history.eligible.length}
              onClick={history.selectVisible}
            >
              {history.eligible.length > 0 &&
              history.eligible.every((run) => history.selected.includes(run.id))
                ? 'Deselect visible'
                : 'Select visible reports'}
            </SecondaryButton>
            <span>{history.selected.length} selected · up to 20 per export</span>
          </Row>
          {history.selected.length > 0 && (
            <QuietButton disabled={busy} onClick={history.clearSelection}>
              Clear selection
            </QuietButton>
          )}
        </div>
        <div className="history-list">
          {history.visible.map((run) => (
            <div className="history-run" key={run.id}>
              <input
                type="checkbox"
                aria-label={`Select run ${run.id.slice(0, 8)}`}
                checked={history.selected.includes(run.id)}
                disabled={
                  busy ||
                  run.stage !== 'completed' ||
                  (!history.selected.includes(run.id) && history.selected.length >= 20)
                }
                onChange={() => history.toggle(run.id)}
              />
              <div className="history-run-title">
                <strong>Screening {run.id.slice(0, 8)}</strong>
                <span>{AgentHelpers.formatRunTime(run.createdAt)}</span>
              </div>
              <Tag $tone={run.stage === 'completed' ? 'success' : 'neutral'}>
                {AgentHelpers.runStageLabels[run.stage]}
              </Tag>
              <QuietButton
                disabled={locked}
                onClick={() => onOpen(run.id)}
                aria-label={`Open run ${run.id.slice(0, 8)}`}
              >
                <ArrowUpRight size={16} />
                Open
              </QuietButton>
            </div>
          ))}
        </div>
        {!history.visible.length && (
          <EmptyState>
            <History size={28} />
            <h3>{runs.length ? 'No matching runs' : 'Your history starts here'}</h3>
            <p>
              {runs.length
                ? 'Try another search or status filter.'
                : 'Saved screening runs will appear here after you start a review.'}
            </p>
          </EmptyState>
        )}
        <p className="history-caption">
          Showing up to 100 recent runs. In-progress, failed, and cancelled runs can be opened;
          completed reports can be exported.
        </p>
      </Panel>
      <Panel className="export-panel">
        <div>
          <h3>Download selected runs</h3>
          <p>One ZIP file, organized by run, with a summary CSV.</p>
        </div>
        <div className="export-controls">
          <SelectField
            label="Export format"
            value={history.format}
            onChange={history.setFormat}
            disabled={busy}
            options={[
              { value: 'pdf', label: 'PDF reports' },
              { value: 'json', label: 'Source JSON + activity' },
              { value: 'both', label: 'PDF + source JSON + activity' },
            ]}
          />
          <PrimaryButton
            disabled={busy || !history.selected.length}
            onClick={() => void history.download()}
          >
            <Download size={15} />
            {busy
              ? `Preparing ${history.progress!.completed} / ${history.progress!.total}…`
              : 'Download ZIP'}
          </PrimaryButton>
          {busy && (
            <QuietButton onClick={history.cancelExport}>
              <X size={14} />
              Cancel export
            </QuietButton>
          )}
        </div>
        {history.format !== 'pdf' && (
          <p className="history-caption">
            Source exports include the saved patient record, cited evidence, signed report, and
            activity trail.
          </p>
        )}
        {history.progress && (
          <progress
            value={history.progress.completed}
            max={history.progress.total}
            aria-label="Export progress"
          />
        )}
        {history.message && <p role="status">{history.message}</p>}
        {history.error && <ErrorMessage role="alert">{history.error}</ErrorMessage>}
      </Panel>
    </HistoryRoot>
  );
}
