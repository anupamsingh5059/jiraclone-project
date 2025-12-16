import { clsx } from "clsx";
import { twMerge } from "tailwind-merge"

export function cn(...inputs) {
  return twMerge(clsx(inputs));
}


export const convertPagination = (params = {}) => {
  const queryParams = { ...params };
  if (queryParams.page !== undefined && queryParams.offset === undefined) {
    const limit = queryParams.limit || 10;
    queryParams.offset = (queryParams.page - 1) * limit;
    delete queryParams.page;
  }
  return queryParams;
};