import { describe,expect,it } from 'vitest';
import { OrderStatus } from '@prisma/client';
import { canTransition } from '../src/services/order-state';

describe('order state machine',()=>{
  it('allows the documented fulfillment path and cancellation before shipping',()=>{
    expect(canTransition(OrderStatus.PENDING,OrderStatus.CONFIRMED)).toBe(true);
    expect(canTransition(OrderStatus.CONFIRMED,OrderStatus.SHIPPED)).toBe(true);
    expect(canTransition(OrderStatus.SHIPPED,OrderStatus.DELIVERED)).toBe(true);
    expect(canTransition(OrderStatus.PENDING,OrderStatus.CANCELLED)).toBe(true);
    expect(canTransition(OrderStatus.CONFIRMED,OrderStatus.CANCELLED)).toBe(true);
  });
  it('rejects all invalid or repeated transitions',()=>{
    expect(canTransition(OrderStatus.PENDING,OrderStatus.SHIPPED)).toBe(false);
    expect(canTransition(OrderStatus.DELIVERED,OrderStatus.CANCELLED)).toBe(false);
    expect(canTransition(OrderStatus.CANCELLED,OrderStatus.CANCELLED)).toBe(false);
    expect(canTransition(OrderStatus.SHIPPED,OrderStatus.CANCELLED)).toBe(false);
  });
});

