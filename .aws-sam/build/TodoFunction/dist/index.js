"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.handler = void 0;
const client_dynamodb_1 = require("@aws-sdk/client-dynamodb");
const lib_dynamodb_1 = require("@aws-sdk/lib-dynamodb");
const uuid_1 = require("uuid");
// Inicializar cliente de DynamoDB
const client = new client_dynamodb_1.DynamoDBClient({});
const docClient = lib_dynamodb_1.DynamoDBDocumentClient.from(client);
const TABLE_NAME = process.env.TABLE_NAME || 'todo-api-table';
/**
 * Handler principal de la función Lambda
 */
const handler = async (event) => {
    console.log('Event:', JSON.stringify(event, null, 2));
    try {
        const httpMethod = event.httpMethod;
        // Manejar método GET
        if (httpMethod === 'GET') {
            return await handleGet();
        }
        // Manejar método POST
        if (httpMethod === 'POST') {
            return await handlePost(event);
        }
        // Método no permitido
        return {
            statusCode: 405,
            headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*'
            },
            body: JSON.stringify({
                message: 'Método no permitido',
                allowedMethods: ['GET', 'POST']
            })
        };
    }
    catch (error) {
        console.error('Error:', error);
        return {
            statusCode: 500,
            headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*'
            },
            body: JSON.stringify({
                message: 'Error interno del servidor',
                error: error instanceof Error ? error.message : 'Unknown error'
            })
        };
    }
};
exports.handler = handler;
/**
 * Maneja peticiones GET - Lista todas las tareas
 */
async function handleGet() {
    try {
        const command = new lib_dynamodb_1.ScanCommand({
            TableName: TABLE_NAME
        });
        const response = await docClient.send(command);
        const todos = (response.Items || []).map(item => ({
            id: item.id,
            titulo: item.titulo,
            completada: item.completada
        }));
        return {
            statusCode: 200,
            headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*'
            },
            body: JSON.stringify({
                message: 'Tareas obtenidas exitosamente',
                count: todos.length,
                data: todos
            })
        };
    }
    catch (error) {
        console.error('Error en GET:', error);
        return {
            statusCode: 400,
            headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*'
            },
            body: JSON.stringify({
                message: 'Error al leer las tareas',
                error: error instanceof Error ? error.message : 'Unknown error'
            })
        };
    }
}
/**
 * Maneja peticiones POST - Actualiza o crea una tarea
 */
async function handlePost(event) {
    try {
        // Validar que exista body
        if (!event.body) {
            return {
                statusCode: 400,
                headers: {
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*'
                },
                body: JSON.stringify({
                    message: 'El body de la petición es requerido'
                })
            };
        }
        // Parsear el body
        let requestBody;
        try {
            requestBody = JSON.parse(event.body);
        }
        catch (e) {
            return {
                statusCode: 400,
                headers: {
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*'
                },
                body: JSON.stringify({
                    message: 'El body debe ser un JSON válido'
                })
            };
        }
        // Validar que exista título (campo requerido)
        if (!requestBody.titulo || typeof requestBody.titulo !== 'string' || requestBody.titulo.trim() === '') {
            return {
                statusCode: 400,
                headers: {
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*'
                },
                body: JSON.stringify({
                    message: 'El campo "titulo" es requerido y debe ser un string no vacío'
                })
            };
        }
        // Generar ID único si no existe
        const id = requestBody.id || (0, uuid_1.v4)();
        // El campo completada es false por defecto
        const completada = requestBody.completada === true;
        // Actualizar o crear el item en DynamoDB
        const command = new lib_dynamodb_1.UpdateCommand({
            TableName: TABLE_NAME,
            Key: { id },
            UpdateExpression: 'SET titulo = :titulo, completada = :completada',
            ExpressionAttributeValues: {
                ':titulo': requestBody.titulo.trim(),
                ':completada': completada
            },
            ReturnValues: 'ALL_NEW'
        });
        const response = await docClient.send(command);
        return {
            statusCode: 200,
            headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*'
            },
            body: JSON.stringify({
                message: 'Tarea actualizada exitosamente',
                data: {
                    id: response.Attributes?.id,
                    titulo: response.Attributes?.titulo,
                    completada: response.Attributes?.completada
                }
            })
        };
    }
    catch (error) {
        console.error('Error en POST:', error);
        return {
            statusCode: 400,
            headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*'
            },
            body: JSON.stringify({
                message: 'Error al actualizar la tarea',
                error: error instanceof Error ? error.message : 'Unknown error'
            })
        };
    }
}
