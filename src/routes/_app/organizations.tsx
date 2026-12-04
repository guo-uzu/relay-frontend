import { createFileRoute, useRouter } from '@tanstack/react-router'
import { useMutation, useQueryClient, useSuspenseQueries, useSuspenseQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { useState } from 'react'
import { toast } from 'sonner'
import { api } from '../../api'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import { Icon } from '../../components/Icon'
import { MAX_ORGS, orgSlug, toastError } from '../../lib'
import { orgQuery, orgsQuery } from '../../queries'
import type { OrgSummary } from '../../types'

export const Route = createFileRoute('/_app/organizations')({
  loader: async ({ context }) => {
    const orgs = await context.queryClient.ensureQueryData(orgsQuery)
    await Promise.all(orgs.map((o) => context.queryClient.ensureQueryData(orgQuery(o.id))))
  },
  component: Organizations,
})

function Organizations() {
  const { orgId, user } = Route.useRouteContext()
  const { data: orgs } = useSuspenseQuery(orgsQuery)
  const fulls = useSuspenseQueries({ queries: orgs.map((o) => orgQuery(o.id)) })
  const isOwner = (i: number) => fulls[i]?.data.members.some((m) => m.userId === user.id && m.role === 'owner') ?? false
  const [toDelete, setToDelete] = useState<OrgSummary | null>(null)
  const atLimit = orgs.length >= MAX_ORGS
  const qc = useQueryClient()
  const router = useRouter()
  const { t } = useTranslation()
  // Clearing the cache makes `/_app` re-read the session and pick the new active org.
  const reload = async () => {
    qc.clear()
    await router.navigate({ to: '/dashboard' })
  }

  const switchOrg = useMutation({
    mutationFn: (o: OrgSummary) => api('/auth/organization/set-active', { organizationId: o.id }),
    onSuccess: (_, o) => {
      toast.success(t('orgs.switched', { name: o.name }))
      return reload()
    },
    onError: toastError,
  })
  const create = useMutation({
    mutationFn: (name: string) => api('/auth/organization/create', { name, slug: orgSlug(name) }),
    onSuccess: (_, name) => {
      toast.success(t('orgs.created', { name }))
      return reload()
    },
    onError: toastError,
  })
  const remove = useMutation({
    mutationFn: (o: OrgSummary) => api('/auth/organization/delete', { organizationId: o.id }),
    onSuccess: (_, o) => {
      setToDelete(null)
      toast.success(t('orgs.deleted', { name: o.name }))
      return reload()
    },
    onError: toastError,
  })

  return (
    <>
      <header className="page-h rise"><div><h1>{t('orgs.title')}</h1><p>{t('orgs.subtitle')}</p></div></header>
      <div className="grid2">
        <section className="panel rise">
          <h2>{t('orgs.yours')}</h2>
          {orgs.map((o, i) => (
            <div className="person" key={o.id}>
              <span className="avatar"><Icon name="building" size={16} /></span>
              <div className="nm">
                <b>{o.name}</b>{o.id === orgId && <span className="you">{t('orgs.current')}</span>}
                {isOwner(i) ? <small>{t('orgs.owner')}</small> : <small>{o.slug}</small>}
              </div>
              {o.id !== orgId && (
                <button className="rl-btn" disabled={switchOrg.isPending} onClick={() => switchOrg.mutate(o)}>{t('orgs.switch')}</button>
              )}
              {isOwner(i) && (
                <button className="icobtn" aria-label={`${t('orgs.delete')}: ${o.name}`} onClick={() => setToDelete(o)}>
                  <Icon name="trash" size={17} />
                </button>
              )}
            </div>
          ))}
        </section>
        <section className="panel rise">
          <h2>{t('orgs.create')}</h2>
          {atLimit && <p className="hint">{t('orgs.limit', { max: MAX_ORGS })}</p>}
          <form
            className="form" style={{ marginTop: 16 }}
            onSubmit={(e) => {
              e.preventDefault()
              create.mutate(String(new FormData(e.currentTarget).get('name')).trim())
            }}
          >
            <label>{t('orgs.name')}<input className="rl-field-input" name="name" required disabled={atLimit} /></label>
            <button className="rl-btn rl-btn-primary" type="submit" disabled={create.isPending || atLimit} style={{ justifyContent: 'center' }}>{t('orgs.createSubmit')}</button>
          </form>
        </section>
      </div>
      <ConfirmDialog
        open={toDelete !== null}
        title={t('orgs.confirmTitle')}
        message={toDelete ? t('orgs.confirmDelete', { name: toDelete.name }) : ''}
        confirmLabel={t('orgs.delete')}
        cancelLabel={t('orgs.cancel')}
        pending={remove.isPending}
        onConfirm={() => toDelete && remove.mutate(toDelete)}
        onClose={() => setToDelete(null)}
      />
    </>
  )
}
