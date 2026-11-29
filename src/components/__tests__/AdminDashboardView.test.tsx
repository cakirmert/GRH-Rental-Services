import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, expect, it, vi } from "vitest"
import AdminDashboardView from "../AdminDashboardView"
import { I18nProvider } from "@/locales/i18n"

const mocks = vi.hoisted(() => ({
  session: undefined as { user: { id: string; role: string } } | undefined,
  status: undefined as "loading" | "authenticated" | "unauthenticated" | undefined,
  stats: vi.fn(),
  accounts: vi.fn(),
  members: vi.fn(),
  deleteAccount: vi.fn(),
}))
vi.mock("next-auth/react", () => ({
  useSession: () => ({
    data: mocks.session,
    status: mocks.status ?? (mocks.session ? "authenticated" : "unauthenticated"),
  }),
}))
vi.mock("@/utils/trpc", () => ({
  useTRPC: () => ({
    pathFilter: () => ({}),

    admin: {
      dashboardStats: { queryOptions: mocks.stats },
      inactiveAccounts: { infiniteQueryOptions: mocks.accounts },
      deleteInactiveAccount: {
        mutationOptions: () => ({ mutate: mocks.deleteAccount, reset: vi.fn(), isPending: false }),
      },
      memberManagement: {
        list: { queryOptions: mocks.members },
        ...Object.fromEntries(
          ["add", "remove", "promoteToAdmin", "demoteFromAdmin"].map((name) => [
            name,
            { mutationOptions: () => ({ mutate: vi.fn(), isPending: false }) },
          ]),
        ),
      },
    },
  }),
}))
vi.mock("@tanstack/react-query", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@tanstack/react-query")>()),
  useQuery: (result: unknown) => result,
  useMutation: (result: unknown) => result,
  useInfiniteQuery: (result: unknown) => result,
  useQueryClient: () => ({ invalidateQueries: vi.fn() }),
}))
vi.mock("@/components/ui/use-toast", () => ({ toast: vi.fn() }))
vi.mock("../admin/ProfilesTab", () => ({ default: () => <p>Profiles view</p> }))
vi.mock("../admin/ItemsTab", () => ({ default: () => <p>Items view</p> }))
vi.mock("../admin/CancelledByStaffTab", () => ({ default: () => <p>Cancellations view</p> }))
vi.mock("../calendar/calendar", () => ({ Calendar: () => <p>Calendar view</p> }))
vi.mock("../DashboardHelpSheet", () => ({ default: () => null }))
vi.mock("../NotAuthorized", () => ({ default: () => <p>Administrator access required</p> }))

const inactiveMember = {
  id: "inactive-staff",
  name: "Alex Sample",
  email: "alex@example.test",
  role: "RENTAL",
  isSuperAdmin: false,
  isInactiveStaff: true,
  lastLoginAt: new Date("2025-10-01T12:00:00Z"),
  lastActiveAt: new Date("2025-10-02T12:00:00Z"),
  blockers: [],
  counts: { ownBookings: 0, assignedBookings: 0, responsibleItems: 0 },
  canDelete: true,
}

beforeEach(() => {
  localStorage.clear()
  vi.clearAllMocks()
  mocks.session = undefined
  mocks.status = undefined
  mocks.stats.mockReturnValue({ data: undefined, isLoading: false, error: null })
  mocks.members.mockReturnValue({ data: [inactiveMember], isLoading: false, refetch: vi.fn() })
  mocks.accounts.mockReturnValue({
    data: { pages: [{ accounts: [inactiveMember], nextCursor: null }] },
    isLoading: false,
    isError: false,
    isFetching: false,
    isFetchedAfterMount: true,
    hasNextPage: false,
    refetch: vi.fn(),
  })
})
afterEach(cleanup)

it("waits for the admin session without showing an access error or fetching statistics", () => {
  mocks.status = "loading"
  const page = () => (
    <I18nProvider>
      <AdminDashboardView onGoBack={vi.fn()} />
    </I18nProvider>
  )
  const view = render(page())
  expect(screen.getByRole("status", { name: "Loading" })).toBeTruthy()
  expect(screen.queryByText("Administrator access required")).toBeNull()
  expect(mocks.stats).not.toHaveBeenCalled()
  mocks.status = "authenticated"
  mocks.session = { user: { id: "admin", role: "ADMIN" } }
  view.rerender(page())
  expect(screen.queryByRole("status", { name: "Loading" })).toBeNull()
  expect(screen.getByRole("heading", { name: "Admin Dashboard" })).toBeTruthy()
  expect(mocks.stats).toHaveBeenCalled()
})

it("keeps hook order stable across session changes and only mounts statistics for admins", () => {
  const view = render(
    <I18nProvider>
      <AdminDashboardView onGoBack={vi.fn()} />
    </I18nProvider>,
  )
  expect(screen.getByText("Administrator access required")).toBeTruthy()
  expect(mocks.stats).not.toHaveBeenCalled()
  mocks.session = { user: { id: "admin", role: "ADMIN" } }
  view.rerender(
    <I18nProvider>
      <AdminDashboardView onGoBack={vi.fn()} />
    </I18nProvider>,
  )
  expect(screen.getByRole("button", { name: /Inactive staff/ })).toBeTruthy()
  expect(mocks.stats).toHaveBeenLastCalledWith(
    undefined,
    expect.objectContaining({ refetchOnWindowFocus: false }),
  )
  mocks.stats.mockClear()
  mocks.session = { user: { id: "admin", role: "USER" } }
  view.rerender(
    <I18nProvider>
      <AdminDashboardView onGoBack={vi.fn()} />
    </I18nProvider>,
  )
  expect(screen.getByText("Administrator access required")).toBeTruthy()
  expect(mocks.stats).not.toHaveBeenCalled()
})

it("opens normal review from home and deletes via badge then confirmation in exactly two clicks", async () => {
  mocks.session = { user: { id: "admin", role: "ADMIN" } }
  render(
    <I18nProvider>
      <AdminDashboardView onGoBack={vi.fn()} />
    </I18nProvider>,
  )
  await userEvent.click(screen.getByRole("button", { name: /Inactive staff/ }))
  expect(screen.getByRole("heading", { name: "Inactive staff" })).toBeTruthy()
  expect(screen.queryByRole("alertdialog")).toBeNull()
  await userEvent.click(screen.getByRole("tab", { name: "Manage Team Members" }))
  await userEvent.click(screen.getByRole("button", { name: "Review inactive staff: Alex Sample" }))
  expect(mocks.accounts).toHaveBeenLastCalledWith(
    { limit: 25, userId: inactiveMember.id },
    expect.objectContaining({ refetchOnMount: "always" }),
  )
  expect(screen.getByRole("alertdialog")).toBeTruthy()
  expect(mocks.deleteAccount).not.toHaveBeenCalled()
  await userEvent.click(screen.getByRole("button", { name: "Confirm deletion" }))
  expect(mocks.deleteAccount).toHaveBeenCalledExactlyOnceWith({
    userId: inactiveMember.id,
    expectedLastLoginAt: inactiveMember.lastLoginAt,
    expectedLastActiveAt: inactiveMember.lastActiveAt,
  })
})
