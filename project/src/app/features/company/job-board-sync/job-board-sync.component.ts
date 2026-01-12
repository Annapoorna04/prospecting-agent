import { Component, OnInit } from '@angular/core';
import { MessageService } from 'primeng/api';
import { UserService } from '../../../shared/services/user.service';
import { CommonService } from '../../../shared/services/common.service';

interface JobBoard {
  id: string;
  name: string;
  logo: string;
  connected: boolean;
  postEnabled: boolean;
  pullEnabled: boolean;
  timeFrame: string;
  jobTransferType: 'push' | 'pull' | null;
}

@Component({
  selector: 'hb-company-job-board-sync',
  templateUrl: './job-board-sync.component.html',
  styleUrls: ['./job-board-sync.component.scss']
})
export class CompanyJobBoardSyncComponent implements OnInit {
  jobBoards: JobBoard[] = [
    {
      id: 'dice',
      name: 'Dice',
      logo: 'assets/images-v2/dice.png',
      connected: false,
      postEnabled: false,
      pullEnabled: false,
      timeFrame: 'daily',
      jobTransferType: null
    },
    {
      id: 'naukri',
      name: 'Naukri',
      logo: 'assets/images-v2/naukari.jpg',
      connected: false,
      postEnabled: false,
      pullEnabled: false,
      timeFrame: 'daily',
      jobTransferType: null
    },
    {
      id: 'indeed',
      name: 'Indeed',
      logo: 'assets/images-v2/indeed.png',
      connected: false,
      postEnabled: false,
      pullEnabled: false,
      timeFrame: 'daily',
      jobTransferType: null
    },
    {
      id: 'google',
      name: 'Google Job Board',
      logo: 'assets/images-v2/google.jpg',
      connected: false,
      postEnabled: false,
      pullEnabled: false,
      timeFrame: 'daily',
      jobTransferType: null
    }
  ];

  timeFrameOptions = [
    { label: 'Daily', value: 'daily' },
    { label: 'Weekly', value: 'weekly' },
    { label: 'Monthly', value: 'monthly' }
  ];

  get connectedJobBoards(): JobBoard[] {
    return this.jobBoards.filter(board => board.connected);
  }

  get unconnectedJobBoards(): JobBoard[] {
    return this.jobBoards.filter(board => !board.connected);
  }

  constructor(
    private messageService: MessageService,
    private userService: UserService,
    private commonService: CommonService
  ) {}

  ngOnInit(): void {
    this.checkJobBoardConnections();
  }

  connectJobBoard(jobBoard: JobBoard): void {
    jobBoard.connected = true;
    jobBoard.postEnabled = false;
    jobBoard.pullEnabled = false;
    jobBoard.jobTransferType = null;
    
    this.saveJobBoardIntegration(jobBoard.id, true);
    
    this.messageService.add({
      severity: 'success',
      summary: 'Connected',
      detail: `${jobBoard.name} connected successfully.`
    });
  }

  disconnectJobBoard(jobBoard: JobBoard, event: Event): void {
    event.stopPropagation();
    
    jobBoard.connected = false;
    jobBoard.postEnabled = false;
    jobBoard.pullEnabled = false;
    jobBoard.jobTransferType = null;
    
    this.saveJobBoardIntegration(jobBoard.id, false);
    
    this.messageService.add({
      severity: 'success',
      summary: 'Disconnected',
      detail: `${jobBoard.name} disconnected successfully.`
    });
  }

  onJobTransferTypeChange(jobBoard: JobBoard, type: 'push' | 'pull'): void {
    jobBoard.jobTransferType = type;
    if (type === 'push') {
      jobBoard.postEnabled = true;
      jobBoard.pullEnabled = false;
    } else {
      jobBoard.postEnabled = false;
      jobBoard.pullEnabled = true;
    }
    this.saveJobBoardSettings(jobBoard);
  }

  executeJobTransfer(jobBoard: JobBoard): void {
    if (!jobBoard.jobTransferType) {
      this.messageService.add({
        severity: 'warn',
        summary: 'Select Transfer Type',
        detail: 'Please select Push Jobs or Pull Jobs first.'
      });
      return;
    }

    if (jobBoard.jobTransferType === 'push') {
      this.messageService.add({
        severity: 'success',
        summary: 'Success',
        detail: `Jobs pushed successfully to ${jobBoard.name}`
      });
    } else {
      this.messageService.add({
        severity: 'success',
        summary: 'Success',
        detail: `Jobs pulled successfully from ${jobBoard.name}`
      });
    }
    
    this.saveJobBoardSettings(jobBoard);
  }

  onTimeFrameChange(jobBoard: JobBoard, timeFrame: string): void {
    jobBoard.timeFrame = timeFrame;
    this.saveJobBoardSettings(jobBoard);
  }


  private checkJobBoardConnections(): void {
    const loginData = this.userService.getLoginData() as any;
    const companyID = loginData?.companyID;

    if (!companyID) {
      return;
    }

  }

  private saveJobBoardIntegration(jobBoardId: string, isActive: boolean): void {
    const loginData = this.userService.getLoginData() as any;
    const companyID = loginData?.companyID;

    if (!companyID) {
      this.messageService.add({
        severity: 'warn',
        summary: 'Company ID missing',
        detail: 'Unable to save integration status. Please sign in again.'
      });
      return;
    }

  }

  private saveJobBoardSettings(jobBoard: JobBoard): void {
    const loginData = this.userService.getLoginData() as any;
    const companyID = loginData?.companyID;

    if (!companyID) {
      return;
    }
  }
}

