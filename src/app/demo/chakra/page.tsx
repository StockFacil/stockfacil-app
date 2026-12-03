"use client";

import {
    Alert,
    Badge,
    Box,
    Button,
    Card,
    ChakraProvider,
    Heading,
    HStack,
    Progress,
    SimpleGrid,
    Spinner,
    Stack,
    Text,
    defaultSystem,
} from "@chakra-ui/react";
import { useDashboard } from "@/hook/useDashboard";

// Chakra UI demo (Unit 1). The provider wraps ONLY this page: Chakra's global styles would
// conflict with Tailwind if they were applied to the whole app.
export default function ChakraDemoPage() {
    return (
        <ChakraProvider value={defaultSystem}>
            <ChakraInventory />
        </ChakraProvider>
    );
}

function ChakraInventory() {
    const { data, isPending, isError, error, refetch } = useDashboard();

    return (
        <Stack gap="6">
            <Box>
                <Heading size="xl">Inventory with Chakra UI</Heading>
                <Text color="fg.muted" mt="1">
                    The same dashboard data, built only with Chakra components (Card, Badge, Progress, Alert).
                </Text>
            </Box>

            {isPending && (
                <HStack>
                    <Spinner size="sm" />
                    <Text>Loading inventory...</Text>
                </HStack>
            )}

            {isError && (
                <Alert.Root status="error">
                    <Alert.Indicator />
                    <Alert.Title>{error.message}</Alert.Title>
                    <Button size="xs" variant="outline" onClick={() => refetch()}>
                        Try again
                    </Button>
                </Alert.Root>
            )}

            {data && (
                <>
                    <SimpleGrid columns={{ base: 1, sm: 2, md: 4 }} gap="4">
                        <Stat label="Total products" value={data.totalProducts} />
                        <Stat label="Low stock" value={data.lowStockCount} tone={data.lowStockCount > 0 ? "red" : "green"} />
                        <Stat label="Inventory value" value={`$${data.inventoryValue.toFixed(2)}`} />
                        <Stat label="Movements today" value={data.todayMovementsCount} />
                    </SimpleGrid>

                    {data.lowStockCount > 0 ? (
                        <Alert.Root status="warning">
                            <Alert.Indicator />
                            <Alert.Title>{data.lowStockCount} products need restocking</Alert.Title>
                        </Alert.Root>
                    ) : (
                        <Alert.Root status="success">
                            <Alert.Indicator />
                            <Alert.Title>All products are above their minimum stock</Alert.Title>
                        </Alert.Root>
                    )}

                    <Stack gap="3">
                        {data.lowStockProducts.map((product) => (
                            <Card.Root key={product.id} size="sm">
                                <Card.Body>
                                    <HStack justify="space-between" mb="2">
                                        <Text fontWeight="medium">{product.name}</Text>
                                        <Badge colorPalette="red">
                                            {product.stock} / {product.minStock}
                                        </Badge>
                                    </HStack>
                                    <Progress.Root value={Math.min(100, (product.stock / Math.max(1, product.minStock)) * 100)} colorPalette="orange" size="sm">
                                        <Progress.Track>
                                            <Progress.Range />
                                        </Progress.Track>
                                    </Progress.Root>
                                </Card.Body>
                            </Card.Root>
                        ))}
                    </Stack>
                </>
            )}
        </Stack>
    );
}

function Stat({ label, value, tone }: { label: string; value: string | number; tone?: "red" | "green" }) {
    return (
        <Card.Root size="sm">
            <Card.Body>
                <Text fontSize="sm" color="fg.muted">
                    {label}
                </Text>
                <Text fontSize="2xl" fontWeight="semibold" color={tone ? `${tone}.600` : undefined}>
                    {value}
                </Text>
            </Card.Body>
        </Card.Root>
    );
}
