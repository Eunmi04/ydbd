export const colors = {
  cream: '#F4F6F2',
  paper: '#FFFFFF',
  green: '#176B4D',
  greenDark: '#0B3D2E',
  greenPale: '#E4F0EA',
  lime: '#B7D86B',
  orange: '#E5B35C',
  orangePale: '#FFF0D3',
  ink: '#10231C',
  muted: '#66756E',
  border: '#D8E1DC',
  danger: '#B84D43',
  shadow: '#0B3D2E',
};

export const money = (value: number) => Math.round(value).toLocaleString('ko-KR');

export const shortDate = (iso: string) => {
  const date = new Date(iso);
  return `${date.getMonth() + 1}월 ${date.getDate()}일 ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
};
