import type { SajuChart } from '../saju/types';

const palette: Record<string, string> = { 목: '#B8E8CB', 화: '#FFC4DC', 토: '#FFE07A', 금: '#C9D9FF', 수: '#C9D9FF' };

export async function makeShareCard(chart: SajuChart, dayMasterName: string): Promise<File> {
  const canvas = document.createElement('canvas'); canvas.width = 1080; canvas.height = 1350;
  const context = canvas.getContext('2d'); if (!context) throw new Error('공유 카드를 만들 수 없어요.');
  const gradient = context.createLinearGradient(0, 0, 900, 1350); gradient.addColorStop(0, '#ffffff'); gradient.addColorStop(1, '#F2F4F6');
  context.fillStyle = gradient; context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = '#3366FF'; context.font = '600 28px sans-serif'; context.letterSpacing = '8px'; context.fillText('블라인드 친구 만들기  ✦', 90, 116);
  context.fillStyle = '#191F28'; context.font = '400 70px serif'; context.letterSpacing = '0px'; context.fillText(`${chart.dayMaster}일간`, 90, 295);
  context.fillStyle = '#3366FF'; context.font = '400 51px serif'; context.fillText(dayMasterName, 90, 377);
  context.fillStyle = '#4E5968'; context.font = '24px sans-serif'; context.fillText('나의 사주 오행', 90, 490);
  const keys = ['목', '화', '토', '금', '수'] as const;
  keys.forEach((element, index) => {
    const y = 550 + index * 94; context.fillStyle = '#191F28'; context.font = '26px sans-serif'; context.fillText(element, 90, y + 27);
    context.fillStyle = '#E5E8EB'; context.beginPath(); context.roundRect(170, y, 650, 34, 17); context.fill();
    context.fillStyle = palette[element]; context.beginPath(); context.roundRect(170, y, Math.max(34, 650 * chart.elements[element] / 8), 34, 17); context.fill();
    context.fillStyle = '#4E5968'; context.textAlign = 'right'; context.fillText(String(chart.elements[element]), 890, y + 27); context.textAlign = 'left';
  });
  context.strokeStyle = '#E5E8EB'; context.lineWidth = 2; context.beginPath(); context.roundRect(64, 1040, 952, 214, 18); context.stroke();
  context.fillStyle = '#191F28'; context.font = '28px sans-serif'; context.fillText('나랑 잘맞는 친구를 찾아보세요', 98, 1110);
  context.fillStyle = '#4E5968'; context.font = '23px sans-serif'; context.fillText('관심사와 취향으로 이어지는 대화 메이트', 98, 1174);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('공유 카드를 저장할 수 없어요.');
  return new File([blob], 'blindfriend-card.png', { type: 'image/png' });
}
