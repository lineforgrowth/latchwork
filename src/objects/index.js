import doors from './doors.js'
import containers from './containers.js'
import controls from './controls.js'
import locks from './locks.js'
import machines from './machines.js'
import { assemble } from '../model.js'

export const groups = ['Doors', 'Containers', 'Controls', 'Locks', 'Machines']
export const objects = [...doors, ...containers, ...controls, ...locks, ...machines].map((d, i) => assemble(d, i))
