import { lazy } from 'react';
import { AppPath } from 'twenty-shared/types';
import { getAppPath } from 'twenty-shared/utils';

import { LazyRoute } from '@/app/components/LazyRoute';
import { NavigatePreservingSearchAndHash } from '@/app/routing/components/NavigatePreservingSearchAndHash';
import {
  createSettingsRouteObjects,
  SettingsRouteOutlet,
} from '@/app/components/SettingsRoutes';
import { type WorkspaceRouteObject } from '@/app/routing/types/WorkspaceRouteObject';
import { StandardObjectNamePlural } from '@/object-metadata/types/StandardObjectNamePlural';
import { RecordIndexSkeletonLoader } from '@/object-record/record-index/components/RecordIndexSkeletonLoader';

const GettingStartedPage = lazy(() =>
  import('~/pages/getting-started/GettingStartedPage').then((module) => ({
    default: module.GettingStartedPage,
  })),
);

const AgentCoreIndexPage = lazy(() =>
  import('~/pages/object-core/AgentCoreIndexPage').then((module) => ({
    default: module.AgentCoreIndexPage,
  })),
);

const AgentCoreShowPage = lazy(() =>
  import('~/pages/object-core/AgentCoreShowPage').then((module) => ({
    default: module.AgentCoreShowPage,
  })),
);

const WorkflowCoreIndexPage = lazy(() =>
  import('~/pages/object-core/WorkflowCoreIndexPage').then((module) => ({
    default: module.WorkflowCoreIndexPage,
  })),
);

const WorkflowCoreShowPage = lazy(() =>
  import('~/pages/object-core/WorkflowCoreShowPage').then((module) => ({
    default: module.WorkflowCoreShowPage,
  })),
);

const RecordIndexPage = lazy(() =>
  import('~/pages/object-record/RecordIndexPage').then((module) => ({
    default: module.RecordIndexPage,
  })),
);

const RecordShowPage = lazy(() =>
  import('~/pages/object-record/RecordShowPage').then((module) => ({
    default: module.RecordShowPage,
  })),
);

const StandalonePageLayoutPage = lazy(() =>
  import('~/pages/page-layout/StandalonePageLayoutPage').then((module) => ({
    default: module.StandalonePageLayoutPage,
  })),
);

const LegacyAiChatPage = lazy(() =>
  import('~/pages/legacy-ai-chat/LegacyAiChatPage').then((module) => ({
    default: module.LegacyAiChatPage,
  })),
);

const InboxPage = lazy(() =>
  import('~/pages/inbox/InboxPage').then((module) => ({
    default: module.InboxPage,
  })),
);

const MobileHomePage = lazy(() =>
  import('~/pages/mobile-home/MobileHomePage').then((module) => ({
    default: module.MobileHomePage,
  })),
);

const NotFound = lazy(() =>
  import('~/pages/not-found/NotFound').then((module) => ({
    default: module.NotFound,
  })),
);

const VigilantLeadsPage = lazy(() =>
  import('~/pages/vigilant/VigilantLeadsPage').then((module) => ({
    default: module.VigilantLeadsPage,
  })),
);

const VigilantProductsPage = lazy(() =>
  import('~/pages/vigilant/VigilantProductsPage').then((module) => ({
    default: module.VigilantProductsPage,
  })),
);

const VigilantQuotesPage = lazy(() =>
  import('~/pages/vigilant/VigilantQuotesPage').then((module) => ({
    default: module.VigilantQuotesPage,
  })),
);

const VigilantForecastingPage = lazy(() =>
  import('~/pages/vigilant/VigilantForecastingPage').then((module) => ({
    default: module.VigilantForecastingPage,
  })),
);

const VigilantCasesPage = lazy(() =>
  import('~/pages/vigilant/VigilantCasesPage').then((module) => ({
    default: module.VigilantCasesPage,
  })),
);

const VigilantKnowledgeBasePage = lazy(() =>
  import('~/pages/vigilant/VigilantKnowledgeBasePage').then((module) => ({
    default: module.VigilantKnowledgeBasePage,
  })),
);

const VigilantApprovalsPage = lazy(() =>
  import('~/pages/vigilant/VigilantApprovalsPage').then((module) => ({
    default: module.VigilantApprovalsPage,
  })),
);

const VigilantReportsPage = lazy(() =>
  import('~/pages/vigilant/VigilantReportsPage').then((module) => ({
    default: module.VigilantReportsPage,
  })),
);

type CreateWorkspaceRouteObjectsArgs = {
  isAdminPageEnabled?: boolean;
};

const MAIN_AND_SIDE_PANEL = ['main', 'side-panel'] as const;
const SETTINGS_ROOT_PATH = AppPath.SettingsCatchAll.replace('/*', '');

export const createWorkspaceRouteObjects = ({
  isAdminPageEnabled,
}: CreateWorkspaceRouteObjectsArgs): WorkspaceRouteObject[] => {
  const settingsRouteObjects = createSettingsRouteObjects({
    isAdminPageEnabled,
  });

  return [
    {
      path: AppPath.GettingStarted,
      element: (
        <LazyRoute>
          <GettingStartedPage />
        </LazyRoute>
      ),
    },
    {
      path: AppPath.WorkflowIndexPage,
      element: (
        <LazyRoute fallback={<RecordIndexSkeletonLoader />}>
          <WorkflowCoreIndexPage />
        </LazyRoute>
      ),
      handle: {
        workspaceSurfaces: MAIN_AND_SIDE_PANEL,
        isLocationExpandableFromSidePanel: true,
      },
    },
    {
      path: getAppPath(AppPath.RecordIndexPage, {
        objectNamePlural: StandardObjectNamePlural.Workflow,
      }),
      element: (
        <NavigatePreservingSearchAndHash
          to={getAppPath(AppPath.WorkflowIndexPage)}
        />
      ),
      handle: { workspaceSurfaces: MAIN_AND_SIDE_PANEL },
    },
    {
      path: AppPath.WorkflowCoreShowPage,
      element: (
        <LazyRoute>
          <WorkflowCoreShowPage />
        </LazyRoute>
      ),
      handle: {
        workspaceSurfaces: MAIN_AND_SIDE_PANEL,
        isLocationExpandableFromSidePanel: true,
      },
    },
    {
      path: AppPath.AgentIndexPage,
      element: (
        <LazyRoute fallback={<RecordIndexSkeletonLoader />}>
          <AgentCoreIndexPage />
        </LazyRoute>
      ),
    },
    {
      path: AppPath.AgentShowPage,
      element: (
        <LazyRoute>
          <AgentCoreShowPage />
        </LazyRoute>
      ),
    },
    {
      path: AppPath.Index,
      element: <RecordIndexSkeletonLoader />,
    },
    {
      path: AppPath.RecordIndexPage,
      element: (
        <LazyRoute fallback={<RecordIndexSkeletonLoader />}>
          <RecordIndexPage />
        </LazyRoute>
      ),
      handle: {
        workspaceSurfaces: MAIN_AND_SIDE_PANEL,
        isLocationExpandableFromSidePanel: true,
      },
    },
    {
      path: AppPath.RecordShowPage,
      element: (
        <LazyRoute>
          <RecordShowPage />
        </LazyRoute>
      ),
      handle: { workspaceSurfaces: MAIN_AND_SIDE_PANEL },
    },
    {
      path: AppPath.PageLayoutPage,
      element: (
        <LazyRoute>
          <StandalonePageLayoutPage />
        </LazyRoute>
      ),
    },
    {
      path: AppPath.AiChat,
      element: (
        <LazyRoute>
          <LegacyAiChatPage />
        </LazyRoute>
      ),
    },
    {
      path: AppPath.AiChatInbox,
      element: (
        <LazyRoute>
          <InboxPage />
        </LazyRoute>
      ),
    },
    {
      path: AppPath.Home,
      element: (
        <LazyRoute>
          <MobileHomePage />
        </LazyRoute>
      ),
    },
    {
      path: SETTINGS_ROOT_PATH,
      element: <SettingsRouteOutlet />,
      children: settingsRouteObjects,
    },
    {
      path: AppPath.Dpa,
      element: null,
    },
    {
      path: AppPath.LeadsPage,
      element: (
        <LazyRoute>
          <VigilantLeadsPage />
        </LazyRoute>
      ),
    },
    {
      path: AppPath.ProductsPage,
      element: (
        <LazyRoute>
          <VigilantProductsPage />
        </LazyRoute>
      ),
    },
    {
      path: AppPath.QuotesPage,
      element: (
        <LazyRoute>
          <VigilantQuotesPage />
        </LazyRoute>
      ),
    },
    {
      path: AppPath.ForecastingPage,
      element: (
        <LazyRoute>
          <VigilantForecastingPage />
        </LazyRoute>
      ),
    },
    {
      path: AppPath.CasesPage,
      element: (
        <LazyRoute>
          <VigilantCasesPage />
        </LazyRoute>
      ),
    },
    {
      path: AppPath.KnowledgeBasePage,
      element: (
        <LazyRoute>
          <VigilantKnowledgeBasePage />
        </LazyRoute>
      ),
    },
    {
      path: AppPath.ApprovalsPage,
      element: (
        <LazyRoute>
          <VigilantApprovalsPage />
        </LazyRoute>
      ),
    },
    {
      path: AppPath.ReportsPage,
      element: (
        <LazyRoute>
          <VigilantReportsPage />
        </LazyRoute>
      ),
    },
    {
      path: AppPath.NotFoundWildcard,
      element: (
        <LazyRoute>
          <NotFound />
        </LazyRoute>
      ),
    },
  ];
};
