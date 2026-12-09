export const colors = {
  cream: '#F5F4EE',
  paper: '#FFFEFB',
  green: '#68775F',
  greenDark: '#3C4934',
  greenPale: '#EBEFE7',
  routeStart: '#39766F',
  routeStartPale: '#E5F0ED',
  routeEnd: '#94651F',
  routeEndPale: '#F6EEDC',
  lime: '#9AA77B',
  orange: '#907B60',
  orangePale: '#F1EDE4',
  ink: '#252821',
  muted: '#74776F',
  border: '#E2E3DB',
  danger: '#B84D43',
  shadow: '#37372D',
};

export const money = (value: number) => Math.round(value).toLocaleString('ko-KR');

export const shortDate = (iso: string) => {
  const date = new Date(iso);
  return `${date.getMonth() + 1}월 ${date.getDate()}일 ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
};
