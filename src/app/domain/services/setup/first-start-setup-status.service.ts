// Copyright (c) Heribert Gasparoli. SPDX-License-Identifier: AGPL-3.0-only

/**
 * Tells, without a session, whether an installation still waits for its own admin account, so the app can open
 * the setup page instead of the login page. isPending answers for the setup page itself. isPendingOnUnusedInstallation
 * answers for the login page: it is true only while nobody has worked with the installation yet, because on an
 * installation in use the login page has to stay the entry page for everybody else and the setup page is opened by
 * its address. Asks the backend only until it has answered "no" once (or the setup was completed here): a claimed
 * installation never becomes claimable again, so later visits of the login page cost no request. A failed request
 * counts as "no" and is not remembered, because the login page must stay usable when the probe fails and the next
 * visit should ask again.
 * @param dataSetupService - Anonymous first-start probe of the backend
 */
import { inject, Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { SetupStatus } from 'src/app/domain/models/setup/setup-status.interface';
import { DataSetupService } from 'src/app/infrastructure/api/data-setup.service';

@Injectable({ providedIn: 'root' })
export class FirstStartSetupStatusService {
  private readonly dataSetupService = inject(DataSetupService);
  private settled = false;

  async isPending(): Promise<boolean> {
    return (await this.readPendingStatus()) !== null;
  }

  async isPendingOnUnusedInstallation(): Promise<boolean> {
    const status = await this.readPendingStatus();
    return status !== null && status.installationInUse !== true;
  }

  private async readPendingStatus(): Promise<SetupStatus | null> {
    if (this.settled) {
      return null;
    }

    try {
      const status = await firstValueFrom(this.dataSetupService.getFirstStartStatus());
      const pending = status?.requiresOwnAdmin === true;
      this.settled = !pending;
      return pending ? status : null;
    } catch {
      return null;
    }
  }

  markCompleted(): void {
    this.settled = true;
  }
}
