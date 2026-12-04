import { queryOptions } from '@tanstack/react-query'
import { api } from './api'
import type { Dashboard, HeaderConfig, Org, OrgSummary, RowsResult, SheetSummary, Session, TableSearch } from './types'

export const PAGE_SIZE = 20

export const sessionQuery = queryOptions({ queryKey: ['session'], queryFn: () => api<Session>('/auth/get-session') })

export const orgsQuery = queryOptions({ queryKey: ['orgs'], queryFn: () => api<OrgSummary[]>('/auth/organization/list') })

export const orgQuery = (orgId: string) =>
  queryOptions({ queryKey: ['org', orgId], queryFn: () => api<Org>(`/auth/organization/get-full-organization?organizationId=${orgId}`) })

export const dashboardQuery = (orgId: string) =>
  queryOptions({ queryKey: ['dashboard', orgId], queryFn: () => api<Dashboard>(`/orgs/${orgId}/dashboard`) })

export const sheetsQuery = (orgId: string) =>
  queryOptions({ queryKey: ['sheets', orgId], queryFn: () => api<SheetSummary[]>(`/google-sheets/${orgId}/sheets`) })

export const headersQuery = (orgId: string, sheetId: string) =>
  queryOptions({ queryKey: ['headers', orgId, sheetId], queryFn: () => api<HeaderConfig[]>(`/google-sheets/${orgId}/sheets/${sheetId}/headers`) })

export const rowsQuery = (orgId: string, sheetId: string, s: TableSearch) =>
  queryOptions({
    queryKey: ['rows', orgId, sheetId, s],
    queryFn: () => api<RowsResult>(`/google-sheets/${orgId}/sheets/${sheetId}/rows`, { ...s, size: PAGE_SIZE }),
  })
