import Link from "next/link";

import { useMemo, useState, useEffect } from "react";

import { useTeam } from "@/context/team-context";
import { PlanEnum } from "@/ee/stripe/constants";
import { DocumentVersion } from "@prisma/client";
import {
  AlertTriangleIcon,
  ArchiveIcon,
  ArchiveRestoreIcon,
  BadgeCheckIcon,
  BadgeInfoIcon,
  DownloadCloudIcon,
  FileBadgeIcon,
  FileDigitIcon,
  FilterIcon,
  MoreHorizontalIcon,
  ServerIcon,
  ThumbsDownIcon,
  ThumbsUpIcon,
  XIcon,
} from "lucide-react";
import { useQueryState, parseAsArrayOf, parseAsString } from "nuqs";
import { toast } from "sonner";
import { mutate } from "swr";

import { usePlan } from "@/lib/swr/use-billing";
import {
  useDocumentVisits,
  type ViewFilters,
} from "@/lib/swr/use-document";
import { cn, durationFormat, timeAgo } from "@/lib/utils";

import ChevronDown from "@/components/shared/icons/chevron-down";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Gauge } from "@/components/ui/gauge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { TimestampTooltip } from "@/components/ui/timestamp-tooltip";
import { BadgeTooltip } from "@/components/ui/tooltip";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Switch } from "@/components/ui/switch";

import { UpgradePlanModal } from "../billing/upgrade-plan-modal";
import { Pagination } from "../documents/pagination";
import { VisitorAvatar } from "./visitor-avatar";
import VisitorChart from "./visitor-chart";
import VisitorClicks from "./visitor-clicks";
import VisitorCustomFields from "./visitor-custom-fields";
import VisitorUserAgent from "./visitor-useragent";
import VisitorUserAgentPlaceholder from "./visitor-useragent-placeholder";
import VisitorVideoChart from "./visitor-video-chart";

interface FilterOption {
  value: string;
  label: string;
}

function FilterSelect({
  options,
  selectedValues,
  onChange,
  placeholder,
  emptyMessage,
  excludeMode,
  onExcludeModeChange,
  triggerIcon,
}: {
  options: FilterOption[];
  selectedValues: string[];
  onChange: (values: string[]) => void;
  placeholder: string;
  emptyMessage: string;
  excludeMode: boolean;
  onExcludeModeChange: (enabled: boolean) => void;
  triggerIcon?: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);

  const selectedLabels = useMemo(() => {
    return selectedValues
      .map((v) => options.find((o) => o.value === v)?.label)
      .filter(Boolean) as string[];
  }, [selectedValues, options]);

  const handleSelect = (value: string) => {
    if (selectedValues.includes(value)) {
      onChange(selectedValues.filter((v) => v !== value));
    } else {
      onChange([...selectedValues, value]);
    }
  };

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation();
    onChange([]);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className={cn(
            "h-9 min-w-40 justify-start gap-2 px-3",
            selectedValues.length > 0 && "bg-muted",
          )}
        >
          {triggerIcon || <FilterIcon className="h-4 w-4 text-muted-foreground" />}
          {selectedValues.length === 0 ? (
            <span className="text-muted-foreground">{placeholder}</span>
          ) : (
            <span className="truncate">
              {selectedLabels.length === 1
                ? selectedLabels[0]
                : `${selectedLabels.length} selected`}
            </span>
          )}
          {selectedValues.length > 0 && (
            <button
              onClick={handleClear}
              className="ml-auto rounded-full p-0.5 hover:bg-accent"
            >
              <XIcon className="h-3 w-3" />
            </button>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80 p-0" align="start">
        <Command>
          <CommandInput placeholder={`Search ${placeholder.toLowerCase()}...`} />
          <CommandList>
            <CommandEmpty>{emptyMessage}</CommandEmpty>
            <CommandGroup>
              <ScrollArea className="max-h-64">
                {options.map((option) => (
                  <CommandItem
                    key={option.value}
                    value={option.value}
                    onSelect={() => handleSelect(option.value)}
                  >
                    <div
                      className={cn(
                        "mr-2 flex h-4 w-4 items-center justify-center rounded-sm border",
                        selectedValues.includes(option.value)
                          ? "bg-primary text-primary-foreground"
                          : "opacity-50",
                      )}
                    >
                      {selectedValues.includes(option.value) && (
                        <CheckIcon className="h-3 w-3" />
                      )}
                    </div>
                    <span className="truncate">{option.label}</span>
                  </CommandItem>
                ))}
              </ScrollArea>
            </CommandGroup>
          </CommandList>
        </Command>
        {options.length > 0 && (
          <div className="flex items-center justify-between border-t p-3">
            <div className="flex items-center gap-2">
              <Switch
                id="exclude-mode"
                checked={excludeMode}
                onCheckedChange={onExcludeModeChange}
              />
              <label
                htmlFor="exclude-mode"
                className="text-sm text-muted-foreground"
              >
                Exclude these
              </label>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                onChange([]);
                setOpen(false);
              }}
              className="text-xs text-muted-foreground"
            >
              Clear all
            </Button>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}

function CheckIcon({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M20 6L9 17l-5-5" />
    </svg>
  );
}

function ActiveFilters({
  filters,
  onClear,
  linkOptions,
  viewerOptions,
  viewOptions,
}: {
  filters: ViewFilters;
  onClear: () => void;
  linkOptions: FilterOption[];
  viewerOptions: FilterOption[];
  viewOptions: FilterOption[];
}) {
  const hasActiveFilters =
    (filters.linkIds?.length ?? 0) > 0 ||
    (filters.viewerEmails?.length ?? 0) > 0 ||
    (filters.viewIds?.length ?? 0) > 0 ||
    (filters.excludeLinkIds?.length ?? 0) > 0 ||
    (filters.excludeViewerEmails?.length ?? 0) > 0 ||
    (filters.excludeViewIds?.length ?? 0) > 0;

  if (!hasActiveFilters) return null;

  const getLabel = (value: string, options: FilterOption[]) => {
    return options.find((o) => o.value === value)?.label ?? value;
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      {filters.linkIds?.map((id) => (
        <Badge key={`link-${id}`} variant="secondary" className="gap-1">
          <span className="text-xs text-muted-foreground">Link:</span>
          {getLabel(id, linkOptions)}
        </Badge>
      ))}
      {filters.excludeLinkIds?.map((id) => (
        <Badge key={`exclude-link-${id}`} variant="outline" className="gap-1">
          <span className="text-xs text-muted-foreground">Not Link:</span>
          {getLabel(id, linkOptions)}
        </Badge>
      ))}
      {filters.viewerEmails?.map((email) => (
        <Badge key={`viewer-${email}`} variant="secondary" className="gap-1">
          <span className="text-xs text-muted-foreground">Viewer:</span>
          {getLabel(email, viewerOptions)}
        </Badge>
      ))}
      {filters.excludeViewerEmails?.map((email) => (
        <Badge
          key={`exclude-viewer-${email}`}
          variant="outline"
          className="gap-1"
        >
          <span className="text-xs text-muted-foreground">Not Viewer:</span>
          {getLabel(email, viewerOptions)}
        </Badge>
      ))}
      {filters.viewIds?.map((id) => (
        <Badge key={`view-${id}`} variant="secondary" className="gap-1">
          <span className="text-xs text-muted-foreground">View:</span>
          {getLabel(id, viewOptions)}
        </Badge>
      ))}
      {filters.excludeViewIds?.map((id) => (
        <Badge key={`exclude-view-${id}`} variant="outline" className="gap-1">
          <span className="text-xs text-muted-foreground">Not View:</span>
          {getLabel(id, viewOptions)}
        </Badge>
      ))}
      <Button
        variant="ghost"
        size="sm"
        onClick={onClear}
        className="h-7 px-2 text-xs text-muted-foreground"
      >
        <XIcon className="mr-1 h-3 w-3" />
        Clear all
      </Button>
    </div>
  );
}

function EmptyFilteredState({
  onClearFilters,
}: {
  onClearFilters: () => void;
}) {
  return (
    <TableRow>
      <TableCell colSpan={5}>
        <div className="flex h-40 w-full flex-col items-center justify-center gap-4">
          <div className="flex flex-col items-center gap-2">
            <FilterIcon className="h-8 w-8 text-muted-foreground/50" />
            <p className="text-lg font-medium text-muted-foreground">
              No views match your filters
            </p>
          </div>
          <p className="text-sm text-muted-foreground/80">
            Try adjusting your filter criteria or clear all filters
          </p>
          <Button variant="outline" size="sm" onClick={onClearFilters}>
            Clear all filters
          </Button>
        </div>
      </TableCell>
    </TableRow>
  );
}

export default function VisitorsTable({
  primaryVersion,
  isVideo = false,
}: {
  primaryVersion: DocumentVersion;
  isVideo?: boolean;
}) {
  const teamInfo = useTeam();
  const teamId = teamInfo?.currentTeam?.id;
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(10);

  const [linkIds, setLinkIds] = useQueryState<string[]>("linkId", {
    parse: (value) => value.split(",").filter(Boolean),
    serialize: (value) => value.join(","),
    defaultValue: [],
  });

  const [excludeLinkIds, setExcludeLinkIds] = useQueryState<string[]>(
    "excludeLinkId",
    {
      parse: (value) => value.split(",").filter(Boolean),
      serialize: (value) => value.join(","),
      defaultValue: [],
    },
  );

  const [viewerEmails, setViewerEmails] = useQueryState<string[]>(
    "viewerEmail",
    {
      parse: (value) => value.split(",").filter(Boolean),
      serialize: (value) => value.join(","),
      defaultValue: [],
    },
  );

  const [excludeViewerEmails, setExcludeViewerEmails] = useQueryState<
    string[]
  >("excludeViewerEmail", {
    parse: (value) => value.split(",").filter(Boolean),
    serialize: (value) => value.join(","),
    defaultValue: [],
  });

  const [viewIds, setViewIds] = useQueryState<string[]>("viewId", {
    parse: (value) => value.split(",").filter(Boolean),
    serialize: (value) => value.join(","),
    defaultValue: [],
  });

  const [excludeViewIds, setExcludeViewIds] = useQueryState<string[]>(
    "excludeViewId",
    {
      parse: (value) => value.split(",").filter(Boolean),
      serialize: (value) => value.join(","),
      defaultValue: [],
    },
  );

  const [linkExcludeMode, setLinkExcludeMode] = useState(
    (excludeLinkIds?.length ?? 0) > 0,
  );
  const [viewerExcludeMode, setViewerExcludeMode] = useState(
    (excludeViewerEmails?.length ?? 0) > 0,
  );
  const [viewExcludeMode, setViewExcludeMode] = useState(
    (excludeViewIds?.length ?? 0) > 0,
  );

  const filters: ViewFilters = useMemo(() => {
    return {
      linkIds: linkExcludeMode ? undefined : linkIds ?? [],
      viewerEmails: viewerExcludeMode ? undefined : viewerEmails ?? [],
      viewIds: viewExcludeMode ? undefined : viewIds ?? [],
      excludeLinkIds: linkExcludeMode ? linkIds ?? [] : [],
      excludeViewerEmails: viewerExcludeMode ? viewerEmails ?? [] : [],
      excludeViewIds: viewExcludeMode ? viewIds ?? [] : [],
    };
  }, [linkIds, viewerEmails, viewIds, linkExcludeMode, viewerExcludeMode, viewExcludeMode]);

  useEffect(() => {
    const hasExclude = (excludeLinkIds?.length ?? 0) > 0;
    const hasInclude = (linkIds?.length ?? 0) > 0;
    if (hasExclude && !linkExcludeMode) {
      setLinkExcludeMode(true);
    } else if (hasInclude && linkExcludeMode) {
      setLinkExcludeMode(false);
    }
  }, [excludeLinkIds, linkIds, linkExcludeMode]);

  useEffect(() => {
    const hasExclude = (excludeViewerEmails?.length ?? 0) > 0;
    const hasInclude = (viewerEmails?.length ?? 0) > 0;
    if (hasExclude && !viewerExcludeMode) {
      setViewerExcludeMode(true);
    } else if (hasInclude && viewerExcludeMode) {
      setViewerExcludeMode(false);
    }
  }, [excludeViewerEmails, viewerEmails, viewerExcludeMode]);

  useEffect(() => {
    const hasExclude = (excludeViewIds?.length ?? 0) > 0;
    const hasInclude = (viewIds?.length ?? 0) > 0;
    if (hasExclude && !viewExcludeMode) {
      setViewExcludeMode(true);
    } else if (hasInclude && viewExcludeMode) {
      setViewExcludeMode(false);
    }
  }, [excludeViewIds, viewIds, viewExcludeMode]);

  const { views, mutate: mutateViews } = useDocumentVisits(
    currentPage,
    pageSize,
    filters,
  );
  const { plan, isTrial, isPaused } = usePlan();
  const isFreePlan = plan === "free";

  const [isLoading, setIsLoading] = useState(false);

  const linkOptions = useMemo<FilterOption[]>(() => {
    if (!views?.viewsWithDuration) return [];
    const uniqueLinks = new Map<string, string>();
    views.viewsWithDuration.forEach((view) => {
      if (view.link?.id && view.link?.name) {
        uniqueLinks.set(view.link.id, view.link.name);
      } else if (view.linkId) {
        uniqueLinks.set(view.linkId, view.linkId);
      }
    });
    return Array.from(uniqueLinks.entries()).map(([id, name]) => ({
      value: id,
      label: name,
    }));
  }, [views?.viewsWithDuration]);

  const viewerOptions = useMemo<FilterOption[]>(() => {
    if (!views?.viewsWithDuration) return [];
    const uniqueViewers = new Map<string, string>();
    views.viewsWithDuration.forEach((view) => {
      const email = view.viewerEmail;
      if (email) {
        const name = view.viewerName || email;
        uniqueViewers.set(email, name);
      } else {
        uniqueViewers.set("anonymous", "Anonymous");
      }
    });
    return Array.from(uniqueViewers.entries()).map(([email, name]) => ({
      value: email,
      label: name === email ? name : `${name} (${email})`,
    }));
  }, [views?.viewsWithDuration]);

  const viewOptions = useMemo<FilterOption[]>(() => {
    if (!views?.viewsWithDuration) return [];
    return views.viewsWithDuration.map((view) => {
      const name = view.viewerName || view.viewerEmail || "Anonymous";
      const time = timeAgo(view.viewedAt);
      const linkName = view.link?.name || view.linkId || "Unknown link";
      const shortId = view.id.slice(0, 8);
      return {
        value: view.id,
        label: `${name} · ${linkName} · ${time} (#${shortId})`,
      };
    });
  }, [views?.viewsWithDuration]);

  const handlePageSizeChange = (newSize: number) => {
    setPageSize(newSize);
    setCurrentPage(1);
  };

  const handleLinkFilterChange = (values: string[]) => {
    if (linkExcludeMode) {
      setExcludeLinkIds(values.length > 0 ? values : null);
    } else {
      setLinkIds(values.length > 0 ? values : null);
    }
    setCurrentPage(1);
  };

  const handleViewerFilterChange = (values: string[]) => {
    if (viewerExcludeMode) {
      setExcludeViewerEmails(values.length > 0 ? values : null);
    } else {
      setViewerEmails(values.length > 0 ? values : null);
    }
    setCurrentPage(1);
  };

  const handleViewFilterChange = (values: string[]) => {
    if (viewExcludeMode) {
      setExcludeViewIds(values.length > 0 ? values : null);
    } else {
      setViewIds(values.length > 0 ? values : null);
    }
    setCurrentPage(1);
  };

  const handleLinkExcludeModeChange = (enabled: boolean) => {
    if (enabled) {
      setExcludeLinkIds(linkIds ?? null);
      setLinkIds(null);
    } else {
      setLinkIds(excludeLinkIds ?? null);
      setExcludeLinkIds(null);
    }
    setLinkExcludeMode(enabled);
    setCurrentPage(1);
  };

  const handleViewerExcludeModeChange = (enabled: boolean) => {
    if (enabled) {
      setExcludeViewerEmails(viewerEmails ?? null);
      setViewerEmails(null);
    } else {
      setViewerEmails(excludeViewerEmails ?? null);
      setExcludeViewerEmails(null);
    }
    setViewerExcludeMode(enabled);
    setCurrentPage(1);
  };

  const handleViewExcludeModeChange = (enabled: boolean) => {
    if (enabled) {
      setExcludeViewIds(viewIds ?? null);
      setViewIds(null);
    } else {
      setViewIds(excludeViewIds ?? null);
      setExcludeViewIds(null);
    }
    setViewExcludeMode(enabled);
    setCurrentPage(1);
  };

  const handleClearAllFilters = () => {
    setLinkIds(null);
    setExcludeLinkIds(null);
    setViewerEmails(null);
    setExcludeViewerEmails(null);
    setViewIds(null);
    setExcludeViewIds(null);
    setLinkExcludeMode(false);
    setViewerExcludeMode(false);
    setViewExcludeMode(false);
    setCurrentPage(1);
  };

  const handleArchiveView = async (
    viewId: string,
    targetId: string,
    isArchived: boolean,
  ) => {
    setIsLoading(true);

    const response = await fetch(
      `/api/teams/${teamId}/views/${viewId}/archive`,
      {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          isArchived: !isArchived,
        }),
      },
    );

    if (!response.ok) {
      toast.error("Failed to archive view");
      return;
    }

    mutateViews();
    mutate(
      `/api/teams/${teamId}/documents/${encodeURIComponent(targetId)}/stats`,
    );

    toast.success(
      !isArchived
        ? "View successfully archived"
        : "View successfully unarchived",
    );
    setIsLoading(false);
  };

  const hasActiveFilters =
    (filters.linkIds?.length ?? 0) > 0 ||
    (filters.viewerEmails?.length ?? 0) > 0 ||
    (filters.viewIds?.length ?? 0) > 0 ||
    (filters.excludeLinkIds?.length ?? 0) > 0 ||
    (filters.excludeViewerEmails?.length ?? 0) > 0 ||
    (filters.excludeViewIds?.length ?? 0) > 0;

  const displayCount = hasActiveFilters
    ? views?.filteredViews ?? views?.totalViews ?? 0
    : views?.totalViews ?? 0;

  return (
    <div className="w-full space-y-4">
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h2>All visitors</h2>
            {displayCount > 0 && (
              <Badge variant="outline" className="text-muted-foreground">
                {displayCount}
                {hasActiveFilters && (
                  <span className="ml-1 text-xs text-muted-foreground/60">
                    filtered
                  </span>
                )}
              </Badge>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <FilterSelect
            options={linkOptions}
            selectedValues={
              linkExcludeMode ? excludeLinkIds ?? [] : linkIds ?? []
            }
            onChange={handleLinkFilterChange}
            placeholder="Filter by link"
            emptyMessage="No links available"
            excludeMode={linkExcludeMode}
            onExcludeModeChange={handleLinkExcludeModeChange}
          />
          <FilterSelect
            options={viewerOptions}
            selectedValues={
              viewerExcludeMode
                ? excludeViewerEmails ?? []
                : viewerEmails ?? []
            }
            onChange={handleViewerFilterChange}
            placeholder="Filter by viewer"
            emptyMessage="No viewers available"
            excludeMode={viewerExcludeMode}
            onExcludeModeChange={handleViewerExcludeModeChange}
          />
          <FilterSelect
            options={viewOptions}
            selectedValues={
              viewExcludeMode ? excludeViewIds ?? [] : viewIds ?? []
            }
            onChange={handleViewFilterChange}
            placeholder="Filter by view"
            emptyMessage="No views available"
            excludeMode={viewExcludeMode}
            onExcludeModeChange={handleViewExcludeModeChange}
          />
        </div>

        <ActiveFilters
          filters={filters}
          onClear={handleClearAllFilters}
          linkOptions={linkOptions}
          viewerOptions={viewerOptions}
          viewOptions={viewOptions}
        />
      </div>

      <div className="overflow-x-auto rounded-md border">
        <Table className="min-w-[700px]">
          <TableHeader>
            <TableRow className="*:whitespace-nowrap *:font-medium hover:bg-transparent">
              <TableHead>Name</TableHead>
              <TableHead>View Duration</TableHead>
              <TableHead>View Completion</TableHead>
              <TableHead>Last Viewed</TableHead>
              <TableHead className="text-center sm:text-right"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {views?.viewsWithDuration.length === 0 &&
              views?.hiddenViewCount === 0 &&
              hasActiveFilters && <EmptyFilteredState onClearFilters={handleClearAllFilters} />}

            {views?.viewsWithDuration.length === 0 &&
              views?.hiddenViewCount === 0 &&
              !hasActiveFilters && (
                <TableRow>
                  <TableCell colSpan={5}>
                    <div className="flex h-40 w-full items-center justify-center">
                      <p>No views yet. Try sharing a link.</p>
                    </div>
                  </TableCell>
                </TableRow>
              )}

            {views?.hiddenViewCount! > 0 && (
              <>
                <TableRow className="">
                  <TableCell colSpan={5} className="text-left sm:text-center">
                    {isPaused &&
                    views?.hiddenFromPause &&
                    views.hiddenFromPause > 0 ? (
                      <div className="flex flex-col items-start justify-center gap-2 sm:flex-row sm:items-center">
                        <span className="flex items-center gap-x-1">
                          <AlertTriangleIcon className="inline-block h-4 w-4 text-orange-500" />
                          {views.hiddenFromPause} visit
                          {views.hiddenFromPause !== 1 ? "s" : ""} occurred
                          after your team was paused and{" "}
                          {views.hiddenFromPause !== 1 ? "are" : "is"}{" "}
                          hidden.{" "}
                        </span>
                        <Link
                          href="/settings/billing"
                          className="font-medium text-orange-600 underline hover:text-orange-700"
                        >
                          Unpause subscription to see all visits
                        </Link>
                      </div>
                    ) : (
                      <div className="flex flex-col items-start justify-center gap-1 sm:flex-row sm:items-center">
                        <span className="flex items-center gap-x-1">
                          <AlertTriangleIcon className="inline-block h-4 w-4 text-yellow-500" />
                          Some older visits may not be shown because your
                          document has more than 20 views.{" "}
                        </span>
                        <UpgradePlanModal
                          clickedPlan={
                            isTrial ? PlanEnum.Business : PlanEnum.Pro
                          }
                          trigger=""
                        >
                          <button className="underline hover:text-gray-800">
                            Upgrade to see full history
                          </button>
                        </UpgradePlanModal>
                      </div>
                    )}
                  </TableCell>
                </TableRow>
                {Array.from({ length: views?.hiddenViewCount! }).map((_, i) => (
                  <VisitorBlurred key={i} />
                ))}
              </>
            )}

            {views?.viewsWithDuration ? (
              views.viewsWithDuration.map((view) => {
                if (view.isArchived) {
                  return (
                    <TableRow
                      key={view.id}
                      className="group/row opacity-50 grayscale"
                    >
                      <TableCell>
                        <div className="flex items-center overflow-visible sm:space-x-3">
                          <VisitorAvatar
                            viewerEmail={view.viewerEmail}
                            isArchived
                          />
                          <div className="min-w-0 flex-1">
                            <div className="focus:outline-none">
                              <p className="flex items-center gap-x-2 overflow-visible text-sm font-medium text-gray-800 dark:text-gray-200">
                                {view.viewerEmail ? (
                                  <>{view.viewerName || view.viewerEmail}</>
                                ) : (
                                  "Anonymous"
                                )}
                              </p>
                              {view.viewerName && view.viewerEmail && (
                                <p className="text-xs text-muted-foreground/60">
                                  {view.viewerEmail}
                                </p>
                              )}
                              <p className="text-xs text-muted-foreground/60 sm:text-sm">
                                {view.link && view.link.name
                                  ? view.link.name
                                  : view.linkId}
                              </p>
                            </div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="">
                        <div className="text-sm text-muted-foreground">
                          {durationFormat(view.totalDuration)}
                        </div>
                      </TableCell>
                      <TableCell className="flex justify-start">
                        <div className="text-sm text-muted-foreground">
                          <Gauge
                            value={view.completionRate}
                            size={"small"}
                            showValue={true}
                          />
                        </div>
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        <TimestampTooltip
                          timestamp={view.viewedAt}
                          side="right"
                          rows={["local", "utc", "unix"]}
                        >
                          <time
                            className="select-none"
                            dateTime={new Date(view.viewedAt).toISOString()}
                          >
                            {timeAgo(view.viewedAt)}
                          </time>
                        </TimestampTooltip>
                      </TableCell>
                      <TableCell className="text-center sm:text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              className="h-8 w-8 p-0 group-hover/row:ring-1 group-hover/row:ring-gray-200 group-hover/row:dark:ring-gray-700"
                              onClick={(e) => {
                                e.stopPropagation();
                                e.preventDefault();
                              }}
                            >
                              <span className="sr-only">Open menu</span>
                              <MoreHorizontalIcon className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuLabel>Actions</DropdownMenuLabel>

                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              className="text-destructive focus:bg-destructive focus:text-destructive-foreground"
                              onClick={(e) => {
                                e.stopPropagation();
                                e.preventDefault();
                                handleArchiveView(
                                  view.id,
                                  view.documentId ?? "",
                                  view.isArchived,
                                );
                              }}
                              disabled={isLoading}
                            >
                              <ArchiveRestoreIcon className="mr-2 h-4 w-4" />
                              Restore
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  );
                }
                return (
                  <Collapsible key={view.id} asChild>
                    <>
                      <CollapsibleTrigger asChild>
                        <TableRow
                          key={view.id}
                          className="group/row cursor-pointer [&[data-state=open]_.chevron]:rotate-180"
                        >
                          <TableCell>
                            <div className="flex items-center overflow-visible sm:space-x-3">
                              <VisitorAvatar viewerEmail={view.viewerEmail} />
                              <div className="min-w-0 flex-1">
                                <div className="focus:outline-none">
                                  <p className="flex items-center gap-x-2 overflow-visible text-sm font-medium text-gray-800 dark:text-gray-200">
                                    {view.viewerEmail ? (
                                      <>
                                        {view.viewerName || view.viewerEmail}{" "}
                                        {view.verified && (
                                          <BadgeTooltip
                                            content="Verified visitor"
                                            key={`verified-${view.id}`}
                                          >
                                            <BadgeCheckIcon className="h-4 w-4 text-emerald-500 hover:text-emerald-600" />
                                          </BadgeTooltip>
                                        )}
                                        {view.internal && (
                                          <BadgeTooltip
                                            content="Internal visitor"
                                            key={`internal-${view.id}`}
                                          >
                                            <BadgeInfoIcon className="h-4 w-4 text-blue-500 hover:text-blue-600" />
                                          </BadgeTooltip>
                                        )}
                                        {view.agreementResponse && (
                                          <BadgeTooltip
                                            content={`Agreed to ${view.agreementResponse.agreement.name}`}
                                            key={`agreement-${view.id}`}
                                          >
                                            <FileBadgeIcon className="h-4 w-4 text-emerald-500 hover:text-emerald-600" />
                                          </BadgeTooltip>
                                        )}
                                        {view.downloadedAt && (
                                          <BadgeTooltip
                                            content={`Downloaded ${timeAgo(view.downloadedAt)}`}
                                            key={`download-${view.id}`}
                                          >
                                            <DownloadCloudIcon className="h-4 w-4 text-cyan-500 hover:text-cyan-600" />
                                          </BadgeTooltip>
                                        )}
                                        {view.dataroomId && (
                                          <BadgeTooltip
                                            content={`Dataroom Visitor`}
                                            key={`dataroom-${view.id}`}
                                          >
                                            <ServerIcon className="h-4 w-4 text-[#fb7a00] hover:text-[#fb7a00]/90" />
                                          </BadgeTooltip>
                                        )}
                                        {view.feedbackResponse && (
                                          <BadgeTooltip
                                            content={`${view.feedbackResponse.data.question}: ${view.feedbackResponse.data.answer}`}
                                            key={`feedback-${view.id}`}
                                          >
                                            {view.feedbackResponse.data
                                              .answer === "yes" ? (
                                              <ThumbsUpIcon className="h-4 w-4 text-gray-500 hover:text-gray-600" />
                                            ) : (
                                              <ThumbsDownIcon className="h-4 w-4 text-gray-500 hover:text-gray-600" />
                                            )}
                                          </BadgeTooltip>
                                        )}
                                      </>
                                    ) : (
                                      "Anonymous"
                                    )}
                                  </p>
                                  {view.viewerName && view.viewerEmail && (
                                    <p className="text-xs text-muted-foreground/60">
                                      {view.viewerEmail}
                                    </p>
                                  )}
                                  <p className="text-xs text-muted-foreground/60 sm:text-sm">
                                    {view.link && view.link.name
                                      ? view.link.name
                                      : view.linkId}
                                  </p>
                                </div>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell className="">
                            <div className="flex items-center space-x-1 text-sm text-muted-foreground">
                              <span>{durationFormat(view.totalDuration)}</span>
                              <ChevronDown className="chevron h-4 w-4 shrink-0 transition-transform duration-200" />
                            </div>
                          </TableCell>
                          <TableCell className="flex justify-start">
                            <div className="text-sm text-muted-foreground">
                              <Gauge
                                value={view.completionRate}
                                size={"small"}
                                showValue={true}
                              />
                            </div>
                          </TableCell>
                          <TableCell className="text-sm text-muted-foreground">
                            <TimestampTooltip
                              timestamp={view.viewedAt}
                              side="right"
                              rows={["local", "utc", "unix"]}
                            >
                              <time
                                className="select-none"
                                dateTime={new Date(view.viewedAt).toISOString()}
                              >
                                {timeAgo(view.viewedAt)}
                              </time>
                            </TimestampTooltip>
                          </TableCell>

                          <TableCell className="text-center sm:text-right">
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button
                                  variant="ghost"
                                  className="h-8 w-8 p-0 group-hover/row:ring-1 group-hover/row:ring-gray-200 group-hover/row:dark:ring-gray-700"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    e.preventDefault();
                                  }}
                                >
                                  <span className="sr-only">Open menu</span>
                                  <MoreHorizontalIcon className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuLabel>
                                  Actions
                                </DropdownMenuLabel>

                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                  className="text-destructive focus:bg-destructive focus:text-destructive-foreground"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    e.preventDefault();
                                    handleArchiveView(
                                      view.id,
                                      view.documentId ?? "",
                                      view.isArchived,
                                    );
                                  }}
                                  disabled={isLoading}
                                >
                                  <ArchiveIcon className="mr-2 h-4 w-4" />
                                  Archive
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </TableCell>
                        </TableRow>
                      </CollapsibleTrigger>

                      <CollapsibleContent asChild>
                        <>
                          <TableRow className="hover:bg-transparent">
                            <TableCell colSpan={5}>
                              {!isFreePlan && (
                                <VisitorCustomFields
                                  viewId={view.id}
                                  teamId={view.teamId!}
                                  documentId={view.documentId!}
                                />
                              )}
                              {!isFreePlan ? (
                                <VisitorUserAgent viewId={view.id} />
                              ) : (
                                <VisitorUserAgentPlaceholder />
                              )}

                              <div className="pb-0.5 pl-0.5 md:pb-1 md:pl-1">
                                <div className="flex items-center gap-x-1 px-1">
                                  <FileDigitIcon className="size-4" /> Document
                                  Version {view.versionNumber}
                                </div>
                              </div>

                              {isVideo ? (
                                <VisitorVideoChart
                                  documentId={view.documentId!}
                                  viewId={view.id}
                                  teamId={view.teamId!}
                                />
                              ) : (
                                <VisitorChart
                                  documentId={view.documentId!}
                                  viewId={view.id}
                                  totalPages={view.versionNumPages}
                                  versionNumber={view.versionNumber}
                                  downloadType={view.downloadType}
                                  downloadMetadata={
                                    view.downloadMetadata as any
                                  }
                                />
                              )}
                              {(!isFreePlan && primaryVersion.type === "pdf") ||
                              primaryVersion.type === "link" ? (
                                <VisitorClicks
                                  teamId={view.teamId!}
                                  documentId={view.documentId!}
                                  viewId={view.id}
                                />
                              ) : null}
                            </TableCell>
                          </TableRow>
                        </>
                      </CollapsibleContent>
                    </>
                  </Collapsible>
                );
              })
            ) : (
              <TableRow>
                <TableCell className="min-w-[100px]">
                  <Skeleton className="h-6 w-full" />
                </TableCell>
                <TableCell className="min-w-[450px]">
                  <Skeleton className="h-6 w-full" />
                </TableCell>
                <TableCell>
                  <Skeleton className="h-6 w-24" />
                </TableCell>
                <TableCell>
                  <Skeleton className="h-6 w-24" />
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
      <Pagination
        itemName="visits"
        currentPage={currentPage}
        pageSize={pageSize}
        totalItems={displayCount}
        totalPages={displayCount ? Math.ceil(displayCount / pageSize) : 0}
        onPageChange={setCurrentPage}
        onPageSizeChange={handlePageSizeChange}
        totalShownItems={
          displayCount
            ? Math.min(
                pageSize,
                displayCount - (currentPage - 1) * pageSize,
              )
            : 0
        }
      />
    </div>
  );
}

const VisitorBlurred = () => {
  return (
    <TableRow className="blur-sm">
      <TableCell className="">
        <div className="flex items-center overflow-visible sm:space-x-3">
          <VisitorAvatar viewerEmail={"abc@example.org"} />
          <div className="min-w-0 flex-1">
            <div className="focus:outline-none">
              <p className="flex items-center gap-x-2 overflow-visible text-sm font-medium text-gray-800 dark:text-gray-200">
                Anonymous
              </p>
              <p className="text-xs text-muted-foreground/60 sm:text-sm">
                Demo link
              </p>
            </div>
          </div>
        </div>
      </TableCell>
      <TableCell className="">
        <div className="text-sm text-muted-foreground">
          {durationFormat(10000)}
        </div>
      </TableCell>
      <TableCell className="flex justify-start">
        <div className="text-sm text-muted-foreground">
          <Gauge value={90} size={"small"} showValue={true} />
        </div>
      </TableCell>
      <TableCell className="text-sm text-muted-foreground">
        <time
          dateTime={new Date(
            new Date().getTime() - 30 * 24 * 60 * 60 * 1000,
          ).toISOString()}
        >
          {timeAgo(new Date(new Date().getTime() - 30 * 24 * 60 * 60 * 1000))}
        </time>
      </TableCell>
      <TableCell className="cursor-pointer p-0 text-center sm:text-right">
        <div className="flex justify-end space-x-1 p-5 [&[data-state=open]>svg.chevron]:rotate-180">
          <ChevronDown className="chevron h-4 w-4 shrink-0 transition-transform duration-200" />
        </div>
      </TableCell>
    </TableRow>
  );
};
