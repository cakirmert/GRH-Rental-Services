// src/components/admin/MembersTab.tsx
"use client"
import React, { useState } from "react"
import { Role } from "@prisma/client"
import { useTRPC } from "@/utils/trpc"
import { useI18n } from "@/locales/i18n"
import { retentionCopy } from "@/locales/retention"
import { SuperAdminHelp } from "./SuperAdminHelp"
import { useSession } from "next-auth/react"

import type { inferRouterOutputs } from "@trpc/server"
import type { AppRouter } from "@/server/routers/appRouter"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from "@/components/ui/card"
import {
  Table,
  TableHeader,
  TableRow,
  TableHead,
  TableBody,
  TableCell,
} from "@/components/ui/table"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
  DialogClose,
  DialogTrigger,
} from "@/components/ui/dialog"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import {
  Loader2,
  UserPlus,
  Trash2,
  Users as UsersIcon,
  AlertTriangle,
  ShieldPlus,
  ShieldMinus,
  Crown,
  Clock3,
} from "lucide-react"
import { toast } from "@/components/ui/use-toast"

import { useQuery, useMutation } from "@tanstack/react-query"

type RouterOutput = inferRouterOutputs<AppRouter>

type MemberManagementUserInList = RouterOutput["admin"]["memberManagement"]["list"][number]

export default function MembersTab({
  onReviewInactive,
}: {
  onReviewInactive: (userId: string) => void
}) {
  const trpc = useTRPC()
  const { t, locale } = useI18n()
  const { data: session } = useSession()
  const isSuperAdmin = Boolean(session?.user?.isSuperAdmin)
  const currentUserId = session?.user?.id

  const [addMemberEmail, setAddMemberEmail] = useState("")
  const [isAddMemberDialogOpen, setIsAddMemberDialogOpen] = useState(false)

  const {
    data: rentalMembers = [],
    isLoading: isLoadingMembers,
    refetch: refetchMembers,
    error: membersError,
  } = useQuery(
    trpc.admin.memberManagement.list.queryOptions(undefined, {
      initialData: [],
    }),
  )

  React.useEffect(() => {
    if (membersError) {
      toast({
        title: t("common.error"),
        description: t("errors.fetchMembersError"),
        variant: "destructive",
      })
      console.error("Error fetching members:", membersError.message)
    }
  }, [membersError, t])

  const addMemberMutation = useMutation(
    trpc.admin.memberManagement.add.mutationOptions({
      onSuccess: (data) => {
        toast({
          title: t("common.success"),
          description: t("adminDashboard.members.memberAdded", { email: data.email }),
        })
        refetchMembers()
        setAddMemberEmail("")
        setIsAddMemberDialogOpen(false)
      },
      onError: (error: { message: string }) => {
        toast({ title: t("common.error"), description: error.message, variant: "destructive" })
      },
    }),
  )

  const removeMemberMutation = useMutation(
    trpc.admin.memberManagement.remove.mutationOptions({
      onSuccess: (data) => {
        toast({
          title: t("common.success"),
          description: t("adminDashboard.members.memberRemoved", { email: data.email }),
        })
        refetchMembers()
      },
      onError: (error: { message: string }) => {
        toast({ title: t("common.error"), description: error.message, variant: "destructive" })
      },
    }),
  )

  const promoteToAdminMutation = useMutation(
    trpc.admin.memberManagement.promoteToAdmin.mutationOptions({
      onSuccess: (data) => {
        toast({
          title: t("common.success"),
          description: `Promoted ${data.email} to admin.`,
        })
        refetchMembers()
      },
      onError: (error: { message: string }) => {
        toast({ title: t("common.error"), description: error.message, variant: "destructive" })
      },
    }),
  )

  const demoteFromAdminMutation = useMutation(
    trpc.admin.memberManagement.demoteFromAdmin.mutationOptions({
      onSuccess: (data) => {
        toast({
          title: t("common.success"),
          description: `Demoted ${data.email} to rental team.`,
        })
        refetchMembers()
      },
      onError: (error: { message: string }) => {
        toast({ title: t("common.error"), description: error.message, variant: "destructive" })
      },
    }),
  )

  const handleAddMemberSubmit = () => {
    if (!addMemberEmail.trim() || !/^\S+@\S+\.\S+$/.test(addMemberEmail.trim())) {
      toast({
        title: t("common.error"),
        description: t("errors.invalidEmail"),
        variant: "destructive",
      })
      return
    }
    addMemberMutation.mutate({ email: addMemberEmail.trim() })
  }

  if (isLoadingMembers && rentalMembers.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-64 gap-2 p-6">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        <p className="text-muted-foreground">{t("common.loading")}...</p>
      </div>
    )
  }

  if (membersError && rentalMembers.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-64 gap-2 text-destructive p-6">
        <AlertTriangle className="h-8 w-8" />
        <p>{t("errors.fetchMembersError")}</p>
        <p className="text-sm text-muted-foreground">{membersError.message}</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="flex flex-col gap-4 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0 space-y-1">
            <div className="flex items-center gap-1.5">
              <CardTitle className="text-xl">{t("adminDashboard.members.title")}</CardTitle>
              <SuperAdminHelp />
            </div>
            <CardDescription>{t("adminDashboard.members.description")}</CardDescription>
          </div>
          <Dialog open={isAddMemberDialogOpen} onOpenChange={setIsAddMemberDialogOpen}>
            <DialogTrigger asChild>
              <Button size="sm" className="min-h-10 w-full shrink-0 text-sm sm:w-auto">
                <UserPlus className="mr-2 h-4 w-4" />
                {t("adminDashboard.members.addMemberButton")}
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>{t("adminDashboard.members.addDialogTitle")}</DialogTitle>
                <DialogDescription>
                  {t("adminDashboard.members.addDialogDescription")}
                </DialogDescription>
              </DialogHeader>
              <div className="py-4 space-y-2">
                <Label htmlFor="add-member-email" className="text-sm">
                  {t("common.email")}
                </Label>
                <Input
                  id="add-member-email"
                  type="email"
                  value={addMemberEmail}
                  onChange={(e) => setAddMemberEmail(e.target.value)}
                  placeholder="user@example.com"
                  className="text-sm h-9"
                />
              </div>
              <DialogFooter>
                <DialogClose asChild>
                  <Button variant="outline" size="sm">
                    {t("common.cancel")}
                  </Button>
                </DialogClose>
                <Button
                  onClick={handleAddMemberSubmit}
                  disabled={addMemberMutation.isPending}
                  size="sm"
                >
                  {addMemberMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  {t("adminDashboard.members.confirmAddButton")}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </CardHeader>
        <CardContent>
          {rentalMembers.length === 0 ? (
            <div className="py-10 text-center text-sm text-muted-foreground flex flex-col items-center gap-3">
              <UsersIcon className="w-12 h-12 text-muted-foreground/40" />
              {t("adminDashboard.members.noMembersYet")}
            </div>
          ) : (
            <div>
              <p className="mb-3 text-xs leading-relaxed text-muted-foreground sm:hidden">
                {retentionCopy[locale].scrollMembers}
              </p>
              <Table className="min-w-[640px]">
                <TableHeader>
                  <TableRow>
                    <TableHead className="pl-4 pr-2 py-3">{t("common.name")}</TableHead>
                    <TableHead className="px-4 py-3">{t("common.email")}</TableHead>
                    <TableHead className="px-4 py-3">{t("common.role")}</TableHead>
                    <TableHead className="text-right pr-4 pl-2 py-3">
                      {t("common.actions")}
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rentalMembers.map((member: MemberManagementUserInList) => (
                    <TableRow key={member.id} className="text-sm">
                      <TableCell className="min-w-[200px] font-medium pl-4 pr-2 py-2.5">
                        <div className="flex flex-wrap items-center gap-2">
                          {member.name || (
                            <span className="italic text-muted-foreground">
                              {t("common.notSet")}
                            </span>
                          )}
                          {member.isInactiveStaff && (
                            <button
                              type="button"
                              onClick={() => onReviewInactive(member.id)}
                              aria-label={`${retentionCopy[locale].review}: ${member.name || member.email}`}
                              className="inline-flex min-h-8 items-center gap-1 whitespace-nowrap rounded-md border border-amber-300 bg-amber-50 px-2 text-xs font-medium text-amber-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:border-amber-600 dark:bg-amber-950/40 dark:text-amber-100"
                            >
                              <Clock3 aria-hidden="true" className="h-3 w-3" />
                              {retentionCopy[locale].inactive}
                            </button>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="px-4 py-2.5">{member.email}</TableCell>
                      <TableCell className="px-4 py-2.5">
                        <Badge variant={member.role === Role.ADMIN ? "default" : "secondary"}>
                          {member.role}
                        </Badge>
                        {member.isSuperAdmin && (
                          <Badge variant="outline" className="ml-1.5 gap-1">
                            <Crown aria-hidden="true" className="h-3 w-3" />
                            {retentionCopy[locale].superAdmin}
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-right space-x-1 pr-4 pl-2 py-2.5">
                        {isSuperAdmin && member.role === Role.RENTAL && (
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 text-primary hover:bg-primary/10"
                                title="Promote to admin"
                              >
                                <ShieldPlus className="h-4 w-4" />
                                <span className="sr-only">Promote to admin</span>
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>Promote to admin?</AlertDialogTitle>
                                <AlertDialogDescription>
                                  {member.email} will gain full admin permissions.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
                                <AlertDialogAction
                                  onClick={() =>
                                    promoteToAdminMutation.mutate({ userId: member.id })
                                  }
                                  disabled={promoteToAdminMutation.isPending}
                                >
                                  {promoteToAdminMutation.isPending && (
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                  )}
                                  Promote
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        )}
                        {isSuperAdmin &&
                          member.role === Role.ADMIN &&
                          !member.isSuperAdmin &&
                          member.id !== currentUserId && (
                            <AlertDialog>
                              <AlertDialogTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-8 w-8 text-muted-foreground hover:bg-muted"
                                  title="Demote to rental team"
                                >
                                  <ShieldMinus className="h-4 w-4" />
                                  <span className="sr-only">Demote from admin</span>
                                </Button>
                              </AlertDialogTrigger>
                              <AlertDialogContent>
                                <AlertDialogHeader>
                                  <AlertDialogTitle>Demote from admin?</AlertDialogTitle>
                                  <AlertDialogDescription>
                                    {member.email} will move back to the rental team.
                                  </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                  <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
                                  <AlertDialogAction
                                    onClick={() =>
                                      demoteFromAdminMutation.mutate({ userId: member.id })
                                    }
                                    disabled={demoteFromAdminMutation.isPending}
                                  >
                                    {demoteFromAdminMutation.isPending && (
                                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    )}
                                    Demote
                                  </AlertDialogAction>
                                </AlertDialogFooter>
                              </AlertDialogContent>
                            </AlertDialog>
                          )}
                        {member.role !== Role.ADMIN && (
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              {/* Ensure Button is the single child for TooltipTrigger */}
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10"
                              >
                                <Trash2 className="h-4 w-4" />
                                <span className="sr-only">
                                  {t("adminDashboard.members.removeButton")}
                                </span>
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>
                                  {t("adminDashboard.members.confirmRemoveTitle")}
                                </AlertDialogTitle>
                                <AlertDialogDescription>
                                  {t("adminDashboard.members.confirmRemoveDescription", {
                                    email: member.email,
                                  })}
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
                                <AlertDialogAction
                                  onClick={() => removeMemberMutation.mutate({ userId: member.id })}
                                  disabled={removeMemberMutation.isPending}
                                >
                                  {removeMemberMutation.isPending && (
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                  )}
                                  {t("adminDashboard.members.confirmRemoveAction")}
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
