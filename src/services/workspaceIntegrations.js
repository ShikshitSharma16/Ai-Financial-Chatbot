export class WorkspaceIntegrationsService {
  static searchGmail(query, userId = 'default') {
    const qLower = query.toLowerCase();
    const mockEmails = [
      {
        id: 'msg_101',
        sender: 'research@goldmansachs.com',
        subject: 'Q2 Equity Strategy & Semiconductor Sector Valuation Update',
        date: new Date(Date.now() - 86400000).toISOString(),
        snippet: 'We maintain an Overweight stance on NVDA and TSM following record datacenter revenue growth.'
      },
      {
        id: 'msg_102',
        sender: 'cfo@ourcompany.com',
        subject: 'Internal Financial Model Review: Apple vs Microsoft Portfolio Allocation',
        date: new Date(Date.now() - 172800000).toISOString(),
        snippet: 'Attached is the updated portfolio model. Please review our exposure ahead of tomorrow investment committee meeting.'
      }
    ];

    const filtered = mockEmails.filter(e => e.subject.toLowerCase().includes(qLower) || e.snippet.toLowerCase().includes(qLower));
    return filtered.length > 0 ? filtered : mockEmails;
  }

  static getUpcomingCalendarEvents(userId = 'default') {
    return [
      {
        id: 'cal_201',
        title: 'NVIDIA (NVDA) Q2 Earnings Call & Webcast',
        time: new Date(Date.now() + 14400000).toLocaleString(),
        description: 'Quarterly conference call covering datacenter sales and Blackwell GPU guidance.'
      },
      {
        id: 'cal_202',
        title: 'Weekly Investment Committee Portfolio Review',
        time: new Date(Date.now() + 86400000).toLocaleString(),
        description: 'Discuss Q3 asset allocation, cash deployment, and tech multiples.'
      }
    ];
  }

  static scheduleCalendarReminder(userId, title, eventTimeStr, description = '') {
    return {
      status: 'success',
      event_id: `event_${Date.now()}`,
      title,
      scheduled_time: eventTimeStr,
      message: `Successfully scheduled calendar reminder: '${title}' for ${eventTimeStr}.`
    };
  }

  static queryGoogleSheets(sheetName, query = '') {
    return {
      sheet_name: sheetName,
      status: 'connected',
      kpi_summary: {
        ARR: '$14.2M (+24% YoY)',
        GrossMargin: '78.5%',
        CACPayback: '11.2 months',
        NDR: '118%'
      },
      recent_changes: 'Q2 Operating Expenses updated by Finance Team (+4.2% vs budget).'
    };
  }
}
