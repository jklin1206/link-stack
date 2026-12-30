import { useState } from 'react';
import { BarChart } from '../bar-chart/BarChart';
import { Tag } from '../../base/Controls';
import { DashboardScreen } from './DashboardScreen';
import { LineChart } from '../line-chart/LineChart';
import { NextStep } from '../next-step/NextStep';
import { Table } from '../table/Table';

const menu = {
  title: 'Harbor Tooling',
  current: 'home',
  onOpen: () => {},
  groups: [
    {
      items: [
        { id: 'home', label: 'Home', icon: 'home' as const },
        { id: 'inbox', label: 'Inbox', icon: 'inbox' as const, count: 4 },
        { id: 'invoices', label: 'Invoices', icon: 'file' as const },
        { id: 'orders', label: 'Orders', icon: 'package' as const },
        { id: 'suppliers', label: 'Suppliers', icon: 'truck' as const },
      ],
    },
    {
      name: 'Agents',
      items: [{ id: 'agents', label: 'Jobs', icon: 'agent' as const, busy: true }],
    },
  ],
  foot: 'Dana Reyes',
};

const onTime = {
  weeks: {
    labels: ['Nov 23', 'Nov 30', 'Dec 7', 'Dec 14', 'Dec 21', 'Dec 28'],
    values: [78, 81, 80, 86, 88, 91],
  },
  months: {
    labels: ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
    values: [64, 70, 69, 74, 79, 88],
  },
};

export default function Example() {
  const [period, setPeriod] = useState<keyof typeof onTime>('weeks');
  return (
    <DashboardScreen
      menu={menu}
      title="Buying"
      first={
        <NextStep
          title="4 orders wait for you"
          line="The oldest one is from Tuesday."
          action={{ label: 'Open them', onPress: () => {} }}
        />
      }
      stats={[
        {
          label: 'Orders',
          value: '312',
          period: 'December',
          change: { text: '8% on last month', up: true, good: true },
        },
        {
          label: 'On time',
          value: '91%',
          period: 'December',
          change: { text: '5 points', up: true, good: true },
        },
        {
          label: 'Spend',
          value: '$84.2K',
          period: 'December',
          change: { text: '3%', up: true, good: false },
        },
        {
          label: 'Done by the agent',
          value: '76%',
          period: 'December',
          change: { text: '14 points', up: true, good: true },
        },
      ]}
      charts={[
        <LineChart
          key="time"
          area
          title="Orders on time"
          line="Percent of orders"
          labels={onTime[period].labels}
          series={[{ name: 'On time', values: onTime[period].values }]}
          period={{
            value: period,
            onChange: (value) => setPeriod(value as keyof typeof onTime),
            options: [
              { value: 'weeks', label: 'Weeks' },
              { value: 'months', label: 'Months' },
            ],
          }}
        />,
        <BarChart
          key="late"
          title="Late orders"
          line="By supplier"
          labels={['Harbor', 'Kestrel', 'Hallam', 'Pike']}
          series={[{ name: 'Late', values: [14, 9, 6, 2] }]}
        />,
      ]}
    >
      <Table
        label="Late now"
        idOf={(order) => order.id}
        nameOf={(order) => order.name}
        onOpen={() => {}}
        rows={[
          { id: '1', name: 'End mills', supplier: 'Harbor', days: 4 },
          { id: '2', name: 'Coolant, 20 L', supplier: 'Kestrel', days: 2 },
        ]}
        columns={[
          { id: 'name', name: 'Late now', cell: (order) => order.name },
          { id: 'supplier', name: 'Supplier', cell: (order) => order.supplier },
          {
            id: 'days',
            name: 'Late by',
            sort: (order) => order.days,
            cell: (order) => <Tag tone="bad">{order.days} days</Tag>,
          },
        ]}
      />
    </DashboardScreen>
  );
}
