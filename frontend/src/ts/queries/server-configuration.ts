import { queryOptions } from "@tanstack/solid-query";
import { baseKey } from "./utils/keys";
import type Ape from "../ape";

type ServerConfiguration = Extract<
  Awaited<ReturnType<typeof Ape.configuration.get>>,
  { status: 200 }
>["body"]["data"];

const queryKeys = {
  root: () => baseKey("serverConfiguration"),
};

//only refetch once on site load
const staleTime = Infinity;

// oxlint-disable-next-line typescript/explicit-function-return-type
export const getServerConfigurationQueryOptions = () =>
  queryOptions({
    queryKey: queryKeys.root(),
    // Flow State: offline, there is no Monkeytype server to ask
    queryFn: async (): Promise<ServerConfiguration> => {
      throw new Error("Flow State has no server configuration");
    },
    retry: false,
    staleTime,
    gcTime: Infinity,
  });
