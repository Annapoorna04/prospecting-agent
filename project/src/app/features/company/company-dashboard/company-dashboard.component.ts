import { Component, OnInit } from '@angular/core';
import { select, Store } from '@ngrx/store';
import { Observable, debounceTime, fromEvent } from 'rxjs';
import { CalendarOptions } from '@fullcalendar/core'; // useful for typechecking
import dayGridPlugin from '@fullcalendar/daygrid';
import { selectLoggedInUser } from '../../../core/store/core.selectors';
import { IAppState } from '../../../core/store/core.state';
import { ICurrentUser } from '../../../core/interfaces/current-user';
import { environment } from '../../../../environments/environment';
import { ECharts, EChartsOption, graphic } from 'echarts';
import { provideEcharts } from 'ngx-echarts';
@Component({
  selector: 'hb-company-dashboard',
  templateUrl: './company-dashboard.component.html',
  styleUrls: ['./company-dashboard.component.scss'],
  providers: [provideEcharts()],
})
export class CompanyDashboardComponent implements OnInit {

  images = {
    oi: `${environment.imageSrc}/oi-2.png`,
    pi: `${environment.imageSrc}/pi.png`,
    invitecollegue: `${environment.imageSrc}/invite-colleague.png`,
    iapplication: `${environment.imageSrc}/interview-application.png`,
    ischedule: `${environment.imageSrc}/interview-schedule.png`,
    icompleted: `${environment.imageSrc}/interview-completed.png`,
    icancel: `${environment.imageSrc}/interview-cancel.png`,
    iyettobe: `${environment.imageSrc}/yts.png`,
  }

  employeeList = [
    { name: 'Roshan', image: 'assets/images/dummy-user.png' },
    { name: 'Utkrista', image: 'assets/images/dummy-user.png' },
    { name: 'Ravi', image: 'assets/images/dummy-user.png' },
    { name: 'Suresh', image: 'assets/images/dummy-user.png' },
    { name: 'Omit', image: 'assets/images/dummy-user.png' },
  ]

  avgTimeJsonData = [
    { name: 'lessThanWeek', displayValue: 'Less Than a week', value: 90 },
    { name: '12week', displayValue: '1-2 Weeks', value: 80 },
    { name: '23week', displayValue: '2-3 Weeks', value: 70 },
    { name: '34week', displayValue: '3-4 Weeks', value: 60 },
  ]

  totalCredit = 2000
  usedCredit = 400
  totalEmployeeCount = 400

  echartsIntance!: ECharts;
  echartsIntanceAvgTimeOption!: ECharts;
  echartStackedBargraphOption!: ECharts;

  option!: EChartsOption

  stackedBarAvgTimeOption!: EChartsOption
  stackedLineBarOption!: EChartsOption

  currentUser$: Observable<ICurrentUser | null>;

  constructor(private store: Store<IAppState>) {
    this.currentUser$ = this.store.pipe(select(selectLoggedInUser));
    this.resize();
  }

  ngOnInit(): void {
    this.updateChartOptions();
    this.updateStackedBarOptions()
    this.updateStackedLineBarOption()
  }

  calendarOptions: CalendarOptions = {
    initialView: 'dayGridMonth',
    plugins: [dayGridPlugin]
  };

  resize() {
    fromEvent(window, 'resize')
      .pipe(debounceTime(200))
      .subscribe((e) => {
        console.log('RESIZE');
        if (this.echartsIntance) {
          this.echartsIntance.resize({
            animation: {
              duration: 1500,
              easing: 'elasticOut',
            },
          });
        }
      });
  }

  onChartInit(echarts: ECharts) {
    this.echartsIntance = echarts;
  }

  onChartInitAvgTimeStacked(echarts: ECharts) {
    this.echartsIntanceAvgTimeOption = echarts
  }

  updateChartOptions() {
    const dataSource = this.getDataSource();

    this.option = {
      dataset: [
        {
          dimensions: ["month", "age", "profession", "score", "date"],
          source: dataSource
        },
        {
          transform: {
            type: 'sort',
            config: { dimension: 'score', order: 'desc' }
          }
        }
      ],
      xAxis: {
        type: 'category',
        axisLabel: { interval: 0, rotate: 30 }
      },
      yAxis: {
        show: false
      },
      series: {
        type: 'bar',
        encode: { x: 'month', y: 'score' },
        datasetIndex: 1,
        itemStyle: {
          color: '#1ba80f' // Set the bar color to #1ba80f
        },
        label: {
          show: true,
          position: 'insideTop',
          formatter: (params: any) => {
            return params.value[3].toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ");
          },
          fontSize: 14, // Adjust the font size as needed
          color: '#FFFFFF' // Optional: Set the text color for better visibility
        }
      }
    };
  }

  updateStackedBarOptions() {
    const dataSource = this.getDataSourceAvgTime();

    this.stackedBarAvgTimeOption = {
      tooltip: {
        trigger: 'axis',
        axisPointer: {
          type: 'shadow' // 'shadow' as default; can also be 'line' or 'shadow'
        }
      },
      legend: {
        show: false
      },
      grid: {
        left: '3%',
        right: '4%',
        bottom: '3%',
        containLabel: true
      },
      xAxis: {
        type: 'value'
      },
      yAxis: {
        type: 'category',
        data: ['3-4 weeks', '2-3 weeks', '1-2 weeks', 'Less than a week',]
      },
      series: dataSource.map((data, index) => ({
        name: data.name,
        type: 'bar',
        stack: 'total',
        label: {
          show: true
        },
        emphasis: {
          focus: 'series'
        },
        data: data.values
      }))
    };
  }



  getDataSourceAvgTime() {
    return [
      {
        name: 'Completion Time',
        values: [90, 40, 60, 70]
      },
    ];
  }

  getDataSource() {
    return [
      ["Jan", 30, "Engineer", 320, "2024-01-15"],    // January -> Jan
      ["Feb", 25, "Teacher", 310, "2024-02-20"],     // February -> Feb
      ["Mar", 28, "Musician", 300, "2024-03-10"],    // March -> Mar
      ["Apr", 40, "Teacher", 290, "2024-04-05"],     // April -> Apr
      ["May", 35, "Engineer", 280, "2024-05-25"],    // May -> May
      ["Jun", 32, "Musician", 270, "2024-06-15"],    // June -> Jun
      ["Jul", 45, "Engineer", 260, "2024-07-20"],    // July -> Jul
      ["Aug", 27, "Teacher", 250, "2024-08-10"],     // August -> Aug
      ["Sep", 50, "Musician", 240, "2024-09-05"],    // September -> Sep
      ["Oct", 37, "Engineer", 230, "2024-10-25"],    // October -> Oct
      ["Nov", 29, "Teacher", 220, "2024-11-15"],     // November -> Nov
      ["Dec", 55, "Musician", 210, "2024-12-05"]
    ];
  }

  updateStackedLineBarOption() {
    const dataSource = this.getDataSourceStackedBar(); // Get data from function
    const colors = ['#418AF0', '#D47AF8', '#4E4BCC', '#D6E353'];

    this.stackedLineBarOption = {
      color: colors,
      tooltip: {
        trigger: 'axis',
        axisPointer: {
          type: 'cross'
        }
      },
      legend: {
        data: ['BotInterview', 'Virtual', 'InPerson', 'TotalInterview']
      },
      xAxis: {
        type: 'category',
        axisTick: {
          alignWithLabel: true
        },
        data: dataSource.map(item => item[0]) // Extracting month from data source
      },
      yAxis: [
        {
          type: 'value',
          name: '',
          position: 'left',
          axisLabel: {
            formatter: '{value}'
          }
        },
        {
          type: 'value',
          show: false,
          name: 'Virtual',
          position: 'right',
          offset: 80,
          axisLabel: {
            formatter: '{value}'
          }
        },
        {
          type: 'value',
          show: false,
          name: 'InPerson',
          position: 'left',
          axisLabel: {
            formatter: '{value}'
          }
        },
        {
          type: 'value',
          show: false,
          name: 'TotalInterview',
          position: 'left',
          axisLabel: {
            formatter: '{value}'
          }
        }
      ],
      series: [
        {
          name: 'BotInterview',
          type: 'bar',
          data: dataSource.map(item => item[1]) // Extracting score from data source
        },
        {
          name: 'Virtual',
          type: 'bar',
          yAxisIndex: 1,
          data: dataSource.map(item => item[2]) // Extracting score from data source
        },
        {
          name: 'InPerson',
          type: 'bar',
          yAxisIndex: 1,
          data: dataSource.map(item => item[3]) // Extracting score from data source
        },
        {
          name: 'TotalInterview',
          type: 'line',
          yAxisIndex: 2,
          data: dataSource.map(item => item[4]) // Extracting age from data source
        }
      ]
    };
  }

  getDataSourceStackedBar(): any[] {
    return [
      ["January", 23, 48, 9, 13],
      ["February", 5, 37, 42, 1],
      ["March", 16, 14, 19, 28],
      ["April", 30, 7, 24, 35],
      // ["May", 12, 20, 25, 8],
      // ["June", 4, 10, 47, 3],
      // ["July", 39, 26, 22, 45],
      // ["August", 29, 18, 8, 27],
      // ["September", 21, 33, 2, 15],
      // ["October", 17, 38, 41, 11],
      // ["November", 31, 44, 36, 19],
      // ["December", 10, 6, 13, 49]
    ];
  }
  prepareSeriesData(data: any[]): any[] {
    return data.map(item => ({
      name: item.name,
      type: item.type || 'bar',
      stack: item.stack || 'total',
      data: item.values
    }));
  }

  onCharrtInitStackedBar(echarts: ECharts) {
    this.echartStackedBargraphOption = echarts
  }


  getAvailableCreditWidth() {
    return `${((this.usedCredit / this.totalCredit) * 100)}%`
  }

  getAvailableTotalCreditWidth() {
    return `${100 - ((this.usedCredit / this.totalCredit) * 100)}%`
  }

}
