import {vi} from 'vitest'
vi.stubGlobal('location',new URL('http://localhost/play.html?camp&fort&perimeter&ironwild=B'))
vi.stubGlobal('navigator',{maxTouchPoints:0})

