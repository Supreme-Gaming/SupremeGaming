import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';

import { MetricStatComponent } from './components/metric-stat/metric-stat.component';
import { ResourceCardComponent } from './components/resource-card/resource-card.component';
import { StatusBadgeComponent } from './components/status-badge/status-badge.component';
import { StickySplitLayoutComponent } from './components/sticky-split-layout/sticky-split-layout.component';

@NgModule({
  imports: [CommonModule],
  declarations: [StatusBadgeComponent, MetricStatComponent, ResourceCardComponent, StickySplitLayoutComponent],
  exports: [StatusBadgeComponent, MetricStatComponent, ResourceCardComponent, StickySplitLayoutComponent],
})
export class UiDashboardModule {}
