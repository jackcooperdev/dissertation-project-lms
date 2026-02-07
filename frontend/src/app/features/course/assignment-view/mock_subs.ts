import { MatTableDataSource } from '@angular/material/table';
import {SubmissionFile} from './assignment-view.component';
export interface AssignmentSubmission {
  studentName: string;
  submittedAt?: Date | null;
  submitted: boolean;
  grade?: number | null;
  files: SubmissionFile[];
}

export const MOCK_SUBMISSIONS: AssignmentSubmission[] = [
  {
    studentName: 'Alice Johnson',
    submitted: true,
    submittedAt: new Date('2025-01-04T14:32:00Z'),
    grade: 78,
    files: [
      {
        _id: 'f1',
        key: 'https://example.com/files/alice-assignment.pdf',
        friendlyName: 'Assignment.pdf'
      }
    ]
  },
  {
    studentName: 'Bob Smith',
    submitted: true,
    submittedAt: new Date('2025-01-05T09:18:00Z'),
    grade: null,
    files: [
      {
        _id: 'f2',
        key: 'https://example.com/files/bob-report.docx',
        friendlyName: 'Report.docx'
      }
    ]
  },
  {
    studentName: 'Charlie Brown',
    submitted: false,
    submittedAt: null,
    grade: null,
    files: []
  }
];

export const dataSource = new MatTableDataSource(MOCK_SUBMISSIONS);
