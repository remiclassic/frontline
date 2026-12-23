import {test,expect,vi,afterEach} from 'vitest';
import {VisibleFrameClock} from '../src/living/VisibleFrameClock';
afterEach(()=>{vi.useRealTimers();vi.unstubAllGlobals();});
test('a stalled visible room processes input without submitting extra scene draws',()=>{
 vi.useFakeTimers();vi.stubGlobal('window',globalThis);
 let enabled=true;
 const update=vi.fn();
 const q=new VisibleFrameClock(()=>enabled,update);
 q.present();vi.advanceTimersByTime(20);q.present();vi.advanceTimersByTime(105);
 expect(update.mock.calls.map(c=>c[1])).toEqual([true,true,false,false,false]);
 expect(vi.getTimerCount()).toBe(1);
 q.present();enabled=false;vi.advanceTimersByTime(150);
 expect(update).toHaveBeenCalledTimes(6);expect(vi.getTimerCount()).toBe(0);
 enabled=true;q.present();q.stop();expect(vi.getTimerCount()).toBe(0);
});
