import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  DownloadIcon,
  FolderSymlinkIcon,
  Loader2,
  MoreHorizontalIcon,
  PencilIcon,
  RefreshCcwIcon,
  Trash2Icon,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@aeromod/ui/components/button";
import { Checkbox } from "@aeromod/ui/components/checkbox";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@aeromod/ui/components/dropdown-menu";
import { Input } from "@aeromod/ui/components/input";
import { getGsxProfiles, revealAddon } from "@/features/addons/api";
import { findProfile, indexProfiles } from "@/features/addons/gsx";
import type { Addon } from "@/features/addons/types";
import { Hint } from "@/components/hint";
import {
  useDisableAddon,
  useEnableAddon,
  useGetAddons,
  useInstallAddon,
  useRenameAddon,
  useUninstallAddon,
} from "@/features/addons/hooks";
import { useConfirm } from "@/hooks/use-confirm";
import { usePrompt } from "@/hooks/use-prompt";

export const Route = createFileRoute("/_app/")({
  component: Index,
});

function Index() {
  const {
    data: addons,
    isLoading: isLoadingAddons,
    refetch: refetchAddons,
  } = useGetAddons();

  const {
    data: profiles,
    error: profileError,
    refetch: refetchProfiles,
  } = useQuery({
    queryKey: ["gsx-profiles"],
    queryFn: getGsxProfiles,
    select: indexProfiles,
    gcTime: 0,
    retry: false,
  });

  const install = useInstallAddon({
    onSuccess: ({ results }) => {
      if (results.length === 0) return;

      const successes = results.filter((r) => r.status === "success");
      const failures = results.filter((r) => r.status === "failure");

      if (successes.length > 0) {
        if (successes.length === 1) {
          toast.success(
            `Addon "${successes[0].id}" was installed successfully.`
          );
        } else {
          toast.success(
            `${successes.length} addons were installed successfully: ${successes
              .map((a) => `"${a.id}"`)
              .join(", ")}.`
          );
        }
      }

      if (failures.length > 0) {
        if (failures.length === 1) {
          toast.error(`Addon installation failed: ${failures[0].error}.`);
        } else {
          toast.error(
            `${failures.length} addons failed to install: ${failures
              .map((a) => `"${a.file}"`)
              .join(", ")}.`
          );
        }
      }

      refetchAddons();
    },
  });

  const [search, setSearch] = useState<string>("");
  const filteredAddons = useMemo(
    () =>
      addons?.filter((a) =>
        a.id.toLowerCase().trim().includes(search.toLowerCase().trim())
      ),
    [addons, search]
  );

  if (isLoadingAddons) {
    return (
      <div className="flex h-full flex-col gap-y-4 p-4">
        <div className="flex w-full items-center justify-between">
          <h1 className="text-2xl font-semibold">Addons</h1>
        </div>
        <div className="flex size-full items-center justify-center">
          <Loader2 className="size-8 animate-spin" />
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col gap-y-6 p-4">
      <div className="flex w-full items-center justify-between">
        <h1 className="text-2xl font-semibold">Addons</h1>
        <div className="flex items-center gap-x-2">
          <Hint label="Reload Addons">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => {
                refetchAddons();
                refetchProfiles();
              }}
            >
              <RefreshCcwIcon />
            </Button>
          </Hint>
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-[300px]"
            placeholder="Search addons..."
          />
          <Button onClick={() => install.mutate()} disabled={install.isPending}>
            {install.isPending ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <DownloadIcon className="size-4" />
            )}
            {install.isPending ? "Installing..." : "Install"}
          </Button>
        </div>
      </div>
      {profileError && (
        <p role="alert" className="text-destructive text-sm">
          Cannot read GSX-Profile Directory. {profileError.message}
        </p>
      )}
      <AddonList
        addons={filteredAddons ?? []}
        profiles={profileError ? null : profiles}
        refetchAddons={refetchAddons}
      />
    </div>
  );
}

interface AddonListProps {
  addons: Addon[];
  profiles: ReadonlyMap<string, string> | null | undefined;
  refetchAddons: () => void;
}

function AddonList({ addons, profiles, refetchAddons }: AddonListProps) {
  const [ConfirmDialog, confirm] = useConfirm();
  const [PromptDialog, prompt] = usePrompt();

  const enable = useEnableAddon({
    onSuccess: () => {
      toast.success("Addon enabled.");
      refetchAddons();
    },
  });

  const disable = useDisableAddon({
    onSuccess: () => {
      toast.success("Addon disabled.");
      refetchAddons();
    },
  });

  const uninstall = useUninstallAddon({
    onSuccess: () => {
      toast.success("Addon uninstalled.");
      refetchAddons();
    },
  });

  const rename = useRenameAddon({
    onSuccess: () => {
      toast.success("Addon renamed.");
      refetchAddons();
    },
  });

  const handleUninstall = async (id: Addon["id"]) => {
    const ok = await confirm({
      title: `Are you sure?`,
      description: `This action cannot be undone. This will permanently uninstall ${id}.`,
    });

    if (ok) {
      uninstall.mutate(id);
    }
  };

  const handleRename = async (id: Addon["id"]) => {
    const name = await prompt({
      title: "Rename addon",
      description: "Specify a new identifier for the addon.",
      initialValue: id,
    });

    rename.mutate({ id: id, newId: name });
  };

  return (
    <>
      <div className="flex flex-col gap-y-2 overflow-y-auto">
        {addons.map((addon) => (
          <div
            key={addon.id}
            className="bg-muted flex items-center justify-between rounded-md border px-4 py-1"
          >
            <div className="flex min-w-0 flex-1 items-center gap-x-4">
              <Checkbox
                aria-label={`Enable ${addon.id}`}
                checked={addon.enabled}
                onCheckedChange={(value) => {
                  if (value === "indeterminate") return;
                  value ? enable.mutate(addon.id) : disable.mutate(addon.id);
                }}
              />
              <div className="min-w-0 break-all">
                <Link
                  to="/addons/$addonId"
                  params={{ addonId: addon.id }}
                  className="underline"
                >
                  {addon.id}
                </Link>
                <div className="flex items-center gap-x-2">
                  <p className="text-muted-foreground text-sm">
                    {addon.creator}
                  </p>
                  <p className="text-sm">v{addon.version}</p>
                </div>
              </div>
            </div>
            {profiles && addon.content_type.toUpperCase() === "SCENERY" && (
              <GsxStatus id={addon.id} profiles={profiles} />
            )}
            <DropdownMenu modal={false}>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="icon">
                  <MoreHorizontalIcon />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-48">
                <DropdownMenuItem
                  onSelect={() => revealAddon(addon.id)}
                  className="cursor-pointer gap-x-2"
                >
                  <FolderSymlinkIcon />
                  <span>Open</span>
                </DropdownMenuItem>
                <DropdownMenuItem
                  onSelect={() => handleRename(addon.id)}
                  className="cursor-pointer gap-x-2"
                >
                  <PencilIcon />
                  <span>Rename</span>
                </DropdownMenuItem>
                <DropdownMenuItem
                  onSelect={() => handleUninstall(addon.id)}
                  className="cursor-pointer gap-x-2"
                >
                  <Trash2Icon />
                  <span>Uninstall</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        ))}
      </div>
      <ConfirmDialog />
      <PromptDialog />
    </>
  );
}

function GsxStatus({
  id,
  profiles,
}: {
  id: string;
  profiles: ReadonlyMap<string, string>;
}) {
  const profile = findProfile(id, profiles);
  return (
    <Hint label={profile ?? "No matching GSX profile found"}>
      <span className="text-muted-foreground mx-4 flex shrink-0 items-center gap-2 text-sm">
        GSX
        <Checkbox
          aria-label={`GSX profile for ${id}`}
          className="disabled:cursor-default disabled:opacity-100"
          checked={Boolean(profile)}
          disabled
        />
      </span>
    </Hint>
  );
}
