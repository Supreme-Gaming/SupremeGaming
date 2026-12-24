import { Component, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { AsyncPipe, DecimalPipe, CurrencyPipe, DatePipe } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import {
  catchError,
  filter,
  map,
  Observable,
  of,
  retry,
  shareReplay,
  startWith,
  switchMap,
  timer,
  withLatestFrom,
} from 'rxjs';

import { IDonationStatus } from '@supremegaming/common/interfaces';
import { DonationService } from '@supremegaming/data-access';
import { HlmAlertImports } from '@supremegaming/ui/helm/alert';
import { HlmCardImports } from '@supremegaming/ui/helm/card';
import { HlmTableImports } from '@supremegaming/ui/helm/table';

@Component({
    selector: 'supremegaming-donation-confirm-status',
    templateUrl: './donation-confirm-status.component.html',
    styleUrls: ['./donation-confirm-status.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [RouterLink, AsyncPipe, DecimalPipe, CurrencyPipe, DatePipe, HlmAlertImports, HlmCardImports, HlmTableImports]
})
export class DonationConfirmStatusComponent implements OnInit {
  public orderId: Observable<string>;

  public order: Observable<Partial<IDonationStatus>>;
  public summary: Observable<{ ign: string; total: number; impact: string }>;
  public playerId: Observable<string>;
  public paymentDate: Observable<Date>;
  public transactionStatus: Observable<string>;
  public disbursementStates = DisbursementStatus;
  public disbursementStatus: Observable<DisbursementStatus>;

  constructor(
    private readonly route: ActivatedRoute,
    private readonly router: Router,
    private readonly ds: DonationService
  ) {}

  public ngOnInit(): void {
    if (this.route.snapshot.params.id === undefined) {
      console.warn('No order ID found, redirecting to donation page');
      this.router.navigate(['/donate']);
    }

    this.orderId = this.route.params.pipe(
      map((params) => params.id),
      filter((id) => !!id),
      shareReplay()
    );

    this.order = this.orderId.pipe(
      switchMap((orderId) => this.ds.donationStatus(orderId)),
      catchError(() => {
        return of(undefined);
      }),
      shareReplay()
    );

    this.summary = this.order.pipe(
      filter((status) => !!status),
      map((status) => {
        const total = parseFloat(status.total);
        const impact = ((total / 600) * 730).toFixed(1);

        return {
          ign: status.characterName,
          total,
          impact,
        };
      }),
      shareReplay()
    );

    this.playerId = this.order.pipe(map((summary) => summary.playerGuid.split('-')[0]));
    this.paymentDate = this.order.pipe(map((summary) => new Date(summary.summary.transactionDate)));
    this.transactionStatus = this.order.pipe(map((summary) => summary.summary.transactionStatus.toLowerCase()));

    this.disbursementStatus = this.order.pipe(
      filter((order) => !!order),
      switchMap((order) => {
        if (order.processed === 'true') {
          return of(DisbursementStatus.SUCCESS);
        }

        return of(true).pipe(
          switchMap(() =>
            timer(1500).pipe(
              switchMap(() => {
                return timer(1500).pipe(
                  withLatestFrom(this.orderId),
                  switchMap(([, orderId]) =>
                    this.ds.donationStatus(orderId).pipe(
                      map((status) => {
                        if (status.processed === 'true') {
                          return DisbursementStatus.SUCCESS;
                        }

                        throw DisbursementStatus.PROCESSING;
                      }),
                      retry({
                        count: 2,
                        delay: 5000,
                        resetOnSuccess: true,
                      }),
                      catchError(() => of(DisbursementStatus.FAILED))
                    )
                  ),
                  startWith(DisbursementStatus.PROCESSING)
                );
              })
            )
          ),
          startWith(DisbursementStatus.PENDING)
        );
      }),
      shareReplay()
    );
  }
}

enum DisbursementStatus {
  PENDING = 'pending',
  PROCESSING = 'processing',
  SUCCESS = 'success',
  FAILED = 'failed',
  DISBURSED = 'disbursed',
  REFUNDED = 'refunded',
}
