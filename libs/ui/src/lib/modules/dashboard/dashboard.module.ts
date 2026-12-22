import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';

import { MetricStatComponent } from './components/metric-stat/metric-stat.component';
import { ResourceCardComponent } from './components/resource-card/resource-card.component';
import { SectionNavComponent } from './components/section-nav/section-nav.component';
import { StatusBadgeComponent } from './components/status-badge/status-badge.component';
import { StatusDotComponent } from './components/status-dot/status-dot.component';
import { StickySplitLayoutComponent } from './components/sticky-split-layout/sticky-split-layout.component';
import { UsageBarComponent } from './components/usage-bar/usage-bar.component';

@NgModule({
  imports: [CommonModule, RouterModule],
  declarations: [
    StatusBadgeComponent,
    StatusDotComponent,
    MetricStatComponent,
    UsageBarComponent,
    ResourceCardComponent,
    StickySplitLayoutComponent,
    SectionNavComponent,
  ],
  exports: [
    StatusBadgeComponent,
    StatusDotComponent,
    MetricStatComponent,
    UsageBarComponent,
    ResourceCardComponent,
    StickySplitLayoutComponent,
    SectionNavComponent,
  ],
})
export class UiDashboardModule {}

export { SectionNavItem, SectionNavSection } from './components/section-nav/section-nav.component';
