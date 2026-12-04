import { useState } from 'react'
import { Link, createFileRoute } from '@tanstack/react-router'
import { useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { api } from '../../../api'
import { Icon } from '../../../components/Icon'
import { num, rel, toastError } from '../../../lib'
import { useImportSheet } from '../../../mutations'
import { sheetsQuery } from '../../../queries'
import { EMPTY_SEARCH } from '../../../types'

export const Route = createFileRoute('/_app/sheets/')({
  loader: ({ context }) => context.queryClient.ensureQueryData(sheetsQuery(context.orgId)),
  component: Sheets,
})

function Sheets() {
  const { t } = useTranslation()
  const { orgId, isAdmin, role } = Route.useRouteContext()
  const { data: sheets } = useSuspenseQuery(sheetsQuery(orgId))
  const qc = useQueryClient()
  const importSheet = useImportSheet(orgId)
  const [scriptKey, setScriptKey] = useState<string | null>(null)
  const genKey = useMutation({
    // Better Auth api-key plugin: org-owned key; the plain key is returned only once
    mutationFn: () => api<{ key: string }>('/auth/api-key/create', { organizationId: orgId, name: 'apps-script' }),
    onSuccess: (r) => setScriptKey(r.key),
    onError: toastError,
  })
  const copy = (text: string) => navigator.clipboard.writeText(text).then(() => toast.success(t('script.copied')), () => toast.error(t('org.copyFailed')))
  const connect = useMutation({
    mutationFn: (f: FormData) => {
      const raw = String(f.get('sheetId')).trim()
      // Accepts a pasted Google Sheets URL or the bare id.
      return api(`/google-sheets/${orgId}/set-sheet-id`, { sheetId: raw.match(/\/d\/([\w-]+)/)?.[1] ?? raw, nameSheet: String(f.get('tab')).trim() })
    },
    onSuccess: () => {
      toast.success(t('sheets.connected'))
      return qc.invalidateQueries({ queryKey: ['sheets', orgId] })
    },
    onError: toastError,
  })

  return (
    <>
      <header className="page-h rise">
        <div><h1>{t('sheets.title')}</h1><p>{t('sheets.hint')}</p></div>
      </header>
      <section className="panel rise" style={{ '--i': 1 } as React.CSSProperties}>
        {sheets.length === 0 && <p className="msg">{t('sheets.empty')}</p>}
        {sheets.map((s) => (
          <div className="sheetrow" key={s.id}>
            <Link className="nm sheetlink" to="/sheets/$sheetId" params={{ sheetId: s.id }} search={EMPTY_SEARCH}>
              <b>{s.name}</b>
              <small>{t('sheets.rowsN', { n: num(s.rowCount) })}{s.importedAt && `, ${t('sheets.importedAgo', { t: rel(s.importedAt) })}`}</small>
            </Link>
            {isAdmin && (
              <button className="icobtn" disabled={importSheet.isPending} onClick={() => importSheet.mutate(s.id)} aria-label={`${s.importedAt ? t('dash.reimport') : t('dash.import')}: ${s.name}`}>
                <Icon name="refresh" size={17} />
              </button>
            )}
          </div>
        ))}
      </section>
      {isAdmin && (
        <section className="panel rise" style={{ '--i': 2 } as React.CSSProperties}>
          <h2>{t('sheets.connect')}</h2>
          <form
            className="form-inline"
            style={{ marginTop: 16 }}
            onSubmit={(e) => {
              e.preventDefault()
              const form = e.currentTarget
              connect.mutate(new FormData(form), { onSuccess: () => form.reset() })
            }}
          >
            <label>{t('sheets.spreadsheetId')}<input className="rl-field-input" name="sheetId" required /></label>
            <label>{t('sheets.tab')}<input className="rl-field-input" name="tab" required /></label>
            <button className="rl-btn rl-btn-primary" type="submit" disabled={connect.isPending}>{t('sheets.connectSubmit')}</button>
          </form>
        </section>
      )}
      {role === 'owner' && (
        <section className="panel rise" style={{ '--i': 3 } as React.CSSProperties}>
          <h2>{t('script.title')}</h2>
          <p className="hint">{t('script.hint')}</p>
          <div className="form" style={{ marginTop: 16 }}>
            <label>{t('script.orgId')}<input className="rl-field-input" readOnly value={orgId} onFocus={(e) => e.currentTarget.select()} /></label>
            <button type="button" className="rl-btn" onClick={() => copy(orgId)}>{t('script.copyOrgId')}</button>
            {scriptKey ? (
              <>
                <label>{t('script.key')}<input className="rl-field-input" readOnly value={scriptKey} onFocus={(e) => e.currentTarget.select()} /></label>
                <p className="hint">{t('script.once')}</p>
                <button type="button" className="rl-btn rl-btn-primary" onClick={() => copy(scriptKey)}>{t('script.copyKey')}</button>
              </>
            ) : (
              <button type="button" className="rl-btn rl-btn-primary" disabled={genKey.isPending} onClick={() => genKey.mutate()}>{t('script.generate')}</button>
            )}
          </div>
        </section>
      )}
    </>
  )
}
