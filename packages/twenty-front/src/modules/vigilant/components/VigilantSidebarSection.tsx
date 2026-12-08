import { CollapsibleNavigationDrawerSection } from '@/ui/navigation/navigation-drawer/components/CollapsibleNavigationDrawerSection';
import { NavigationDrawerItem } from '@/ui/navigation/navigation-drawer/components/NavigationDrawerItem';
import { useLingui } from '@lingui/react/macro';
import { useLocation } from 'react-router-dom';
import { AppPath } from 'twenty-shared/types';
import { getAppPath } from 'twenty-shared/utils';
import {
  IconBook,
  IconBox,
  IconChartBar,
  IconChartLine,
  IconChecks,
  IconFileText,
  IconInbox,
  IconTarget,
} from 'twenty-ui/icon';

export const VigilantSidebarSection = () => {
  const { t } = useLingui();
  const { pathname } = useLocation();

  const items = [
    { label: t`Leads`, to: getAppPath(AppPath.LeadsPage), Icon: IconTarget },
    {
      label: t`Products`,
      to: getAppPath(AppPath.ProductsPage),
      Icon: IconBox,
    },
    {
      label: t`Quotes`,
      to: getAppPath(AppPath.QuotesPage),
      Icon: IconFileText,
    },
    {
      label: t`Forecasts`,
      to: getAppPath(AppPath.ForecastingPage),
      Icon: IconChartLine,
    },
    { label: t`Cases`, to: getAppPath(AppPath.CasesPage), Icon: IconInbox },
    {
      label: t`Knowledge Base`,
      to: getAppPath(AppPath.KnowledgeBasePage),
      Icon: IconBook,
    },
    {
      label: t`Approvals`,
      to: getAppPath(AppPath.ApprovalsPage),
      Icon: IconChecks,
    },
    {
      label: t`Reports`,
      to: getAppPath(AppPath.ReportsPage),
      Icon: IconChartBar,
    },
  ];

  return (
    <CollapsibleNavigationDrawerSection
      sectionId="workspace/vigilant-suite"
      label={t`Vigilant Suite`}
    >
      {items.map((item) => (
        <NavigationDrawerItem
          key={item.to}
          label={item.label}
          to={item.to}
          Icon={item.Icon}
          active={pathname === item.to}
        />
      ))}
    </CollapsibleNavigationDrawerSection>
  );
};
