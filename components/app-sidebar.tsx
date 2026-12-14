
import { OrganizationSwitcher, UserButton } from "@clerk/nextjs"
import { auth } from "@clerk/nextjs/server"
import Image from "next/image"
import Link from "next/link"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarRail,
  SidebarTrigger,
} from "@/components/ui/sidebar"
import { WorkflowNav } from "@/features/workflows/components/workflow-nav"
import { listWorkflows } from "@/features/workflows/data"
import { createWorkflowAction } from "@/features/workflows/actions"
import { HelpCircle, Settings } from "lucide-react"

export async function AppSidebar() {
  const { orgId } = await auth()
  const workflows = orgId ? await listWorkflows(orgId) : []

  return (
    <Sidebar variant="inset" collapsible="icon">
      <SidebarHeader className="flex-row items-center justify-between group-data-[state=collapsed]:justify-center">
        <Link href="/" aria-label="Relaya home" className="flex size-9 shrink-0 items-center justify-center rounded-md hover:bg-sidebar-accent">
          <Image src="/logo.svg" alt="" width={25} height={18} />
        </Link>
        <SidebarTrigger />
      </SidebarHeader>
      <SidebarContent>
        <WorkflowNav workflows={workflows} onCreateWorkflow={createWorkflowAction} />
      </SidebarContent>
      <SidebarFooter>
        <div className="min-w-0 group-data-[state=collapsed]:hidden">
          <OrganizationSwitcher
            afterCreateOrganizationUrl="/workflows"
            afterSelectOrganizationUrl="/workflows"
            afterLeaveOrganizationUrl="/workflows"
            hidePersonal
            appearance={{
              elements: {
                rootBox: "w-full",
                organizationSwitcherTrigger: "w-full justify-between",
              },
            }}
          />
        </div>
        <Link href="mailto:support@relaya.app" className="flex h-9 items-center gap-2 rounded-md px-2 text-sm hover:bg-sidebar-accent group-data-[state=collapsed]:justify-center" title="Help and support">
          <HelpCircle className="size-4 shrink-0" /><span className="group-data-[state=collapsed]:hidden">Help and support</span>
        </Link>
        <Link href="/organization-profile" className="flex h-9 items-center gap-2 rounded-md px-2 text-sm hover:bg-sidebar-accent group-data-[state=collapsed]:justify-center" title="Settings">
          <Settings className="size-4 shrink-0" /><span className="group-data-[state=collapsed]:hidden">Settings</span>
        </Link>
        <UserButton
          appearance={{
            elements: {
              rootBox: "w-full",
              userButtonTrigger: "w-full justify-start group-data-[state=collapsed]:justify-center",
              userButtonOuterIdentifier: "group-data-[state=collapsed]:hidden",
            },
          }}
        />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}
