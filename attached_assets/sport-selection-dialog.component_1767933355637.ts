import { Component, Inject } from '@angular/core';
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';

export interface SportSelectionDialogData {
  courtName: string;
  currentSport: string;
  availableSports: string[];
}

@Component({
  selector: 'app-sport-selection-dialog',
  templateUrl: './sport-selection-dialog.component.html',
  styleUrls: ['./sport-selection-dialog.component.scss'],
  standalone: false
})
export class SportSelectionDialogComponent {
  selectedSport: string;

  constructor(
    public dialogRef: MatDialogRef<SportSelectionDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: SportSelectionDialogData
  ) {
    this.selectedSport = data.currentSport;
  }

  onCancel(): void {
    this.dialogRef.close(null);
  }

  onConfirm(): void {
    this.dialogRef.close(this.selectedSport);
  }

  selectSport(sport: string): void {
    this.selectedSport = sport;
  }
}
